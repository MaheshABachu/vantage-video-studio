/**
 * Instagram Reels publishing (Instagram API with Unified login → graph.facebook.com).
 *
 * Auth: .auth/instagram-token.txt — line 1 the access token, line 2 the Instagram account id
 * (both from the Meta app dashboard: Instagram API → API setup with Unified login → Generate access tokens).
 * Never print or commit the token.
 *
 * Flow: create a REELS container with upload_type=resumable → upload the MP4 bytes straight from disk to
 * rupload.facebook.com (no public URL needed) → poll until the container is FINISHED → media_publish.
 */
import fs from "node:fs";
import path from "node:path";
import { paths } from "./config";

const GRAPH = "https://graph.facebook.com/v23.0";
const RUPLOAD = "https://rupload.facebook.com/ig-api-upload/v23.0";
const TOKEN_FILE = path.join(paths.root, ".auth", "instagram-token.txt");

export interface InstagramAuth {
  token: string;
  igUserId: string;
}

export function instagramAuth(): InstagramAuth {
  if (!fs.existsSync(TOKEN_FILE)) throw new Error(`missing ${TOKEN_FILE} (line 1: access token, line 2: Instagram account id)`);
  const [token, igUserId] = fs.readFileSync(TOKEN_FILE, "utf8").split(/\r?\n/).map((s) => s.trim());
  if (!token || !igUserId || !/^\d+$/.test(igUserId)) throw new Error("instagram-token.txt needs the token on line 1 and the numeric account id on line 2");
  return { token, igUserId };
}

/** Graph API call; errors are rethrown without the token. */
async function graph<T>(auth: InstagramAuth, method: "GET" | "POST", pathAndQuery: string, body?: Record<string, string>): Promise<T> {
  const url = new URL(`${GRAPH}/${pathAndQuery}`);
  const init: RequestInit = { method, headers: { Authorization: `Bearer ${auth.token}` } };
  if (body) init.body = new URLSearchParams(body);
  const res = await fetch(url, init);
  const json = (await res.json()) as T & { error?: { message: string; code: number; error_subcode?: number } };
  if (json.error) {
    const hint = json.error.code === 190 ? " (token expired or revoked: generate a new one in the Meta app dashboard)" : "";
    throw new Error(`Instagram API: ${json.error.message.split(auth.token).join("<token>")}${hint}`);
  }
  return json;
}

export async function instagramAccount(auth: InstagramAuth) {
  return graph<{ id: string; username: string; media_count: number }>(auth, "GET", `${auth.igUserId}?fields=username,media_count`);
}

export async function publishReel(
  auth: InstagramAuth,
  opts: { file: string; caption: string; coverMs?: number; onProgress?: (msg: string) => void },
): Promise<{ mediaId: string; permalink: string }> {
  const log = opts.onProgress ?? (() => {});
  const size = fs.statSync(opts.file).size;

  // 1. Container
  const container = await graph<{ id: string; uri?: string }>(auth, "POST", `${auth.igUserId}/media`, {
    media_type: "REELS",
    upload_type: "resumable",
    caption: opts.caption,
    share_to_feed: "true",
    ...(opts.coverMs !== undefined ? { thumb_offset: String(opts.coverMs) } : {}),
  });
  log(`container ${container.id}`);

  // 2. Upload bytes from disk
  const up = await fetch(container.uri ?? `${RUPLOAD}/${container.id}`, {
    method: "POST",
    headers: { Authorization: `OAuth ${auth.token}`, offset: "0", file_size: String(size), "Content-Type": "application/octet-stream" },
    body: fs.readFileSync(opts.file),
  });
  const upJson = (await up.json().catch(() => ({}))) as { success?: boolean; debug_info?: { message?: string } };
  if (!up.ok || upJson.success === false) throw new Error(`upload failed (${up.status}): ${upJson.debug_info?.message ?? JSON.stringify(upJson)}`);
  log(`uploaded ${(size / 1e6).toFixed(1)} MB`);

  // 3. Wait for Instagram to process the video
  const started = Date.now();
  for (;;) {
    const s = await graph<{ status_code: string; status?: string }>(auth, "GET", `${container.id}?fields=status_code,status`);
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram couldn't process the video: ${s.status ?? s.status_code}`);
    if (Date.now() - started > 10 * 60_000) throw new Error("processing took over 10 minutes; check the container later");
    log(`processing (${s.status_code})…`);
    await new Promise((r) => setTimeout(r, 5000));
  }

  // 4. Publish
  const pub = await graph<{ id: string }>(auth, "POST", `${auth.igUserId}/media_publish`, { creation_id: container.id });
  const media = await graph<{ permalink?: string }>(auth, "GET", `${pub.id}?fields=permalink`);
  return { mediaId: pub.id, permalink: media.permalink ?? `https://www.instagram.com/` };
}
