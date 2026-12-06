/**
 * Publish a rendered brief.
 *
 *   npm run publish -- <brief-id> --youtube [--privacy=private|unlisted|public] [--at="YYYY-MM-DD HH:MM"] [--dry-run]
 *   npm run publish -- <brief-id> --instagram [--cover=<ms>] [--dry-run]     (see publish-instagram.ts)
 *
 * YouTube: uploads build/final.mp4 with the title/description/hashtags from script.json captions,
 * marks the synthetic voice (containsSyntheticMedia), and records the result in briefs/<id>/published.json.
 * --at schedules it (interpreted in SLOT_TIMEZONE); YouTube requires scheduled videos to be private until then.
 * Default privacy is private. Note: until the Google Cloud project passes YouTube's API audit, every upload
 * is forced to private by YouTube — flip it to public in Studio.
 *
 * Auth: .auth/youtube-client.json (Desktop OAuth client). First run opens the browser once and saves a
 * refresh token to .auth/youtube-token.json. Both are git-ignored; never print or commit them.
 */
import { exec } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { youtube } from "@googleapis/youtube";
import { OAuth2Client, type Credentials } from "google-auth-library";
import { assertBrief, briefPaths, markStep, parseArgs, readJson, writeJson } from "./brief";
import { instagramAccount, instagramAuth, publishReel } from "./publish-instagram";
import { env, paths } from "./config";
import { VideoScript } from "./types";

const AUTH_DIR = path.join(paths.root, ".auth");
const CLIENT_FILE = path.join(AUTH_DIR, "youtube-client.json");
const TOKEN_FILE = path.join(AUTH_DIR, "youtube-token.json");
const SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"];

/* ---------------------------------------------------------------- auth */

function loadClient(redirectUri?: string): OAuth2Client {
  if (!fs.existsSync(CLIENT_FILE)) throw new Error(`missing ${CLIENT_FILE} (Desktop OAuth client JSON from Google Cloud)`);
  const raw = JSON.parse(fs.readFileSync(CLIENT_FILE, "utf8"));
  const c = raw.installed;
  if (!c?.client_id || !c?.client_secret) throw new Error("youtube-client.json must be a Desktop app client (has an `installed` block)");
  const client = new OAuth2Client({ clientId: c.client_id, clientSecret: c.client_secret, redirectUri });
  client.on("tokens", (t) => saveToken({ ...readToken(), ...t }));
  return client;
}

function readToken(): Credentials | null {
  return fs.existsSync(TOKEN_FILE) ? (JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8")) as Credentials) : null;
}

function saveToken(t: Credentials) {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(t, null, 2));
}

/** Loopback OAuth: local server on a free port, open the consent page, wait for the redirect. */
async function signIn(): Promise<OAuth2Client> {
  const server = http.createServer();
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  const client = loadClient(`http://localhost:${port}`);
  const url = client.generateAuthUrl({ access_type: "offline", prompt: "consent", scope: SCOPES });

  const code = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("sign-in timed out after 5 minutes")), 5 * 60_000);
    server.on("request", (req, res) => {
      const q = new URL(req.url ?? "/", `http://localhost:${port}`).searchParams;
      const err = q.get("error");
      const c = q.get("code");
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(err ? `<p>Sign-in failed: ${err}. You can close this tab.</p>` : "<p>Signed in to the Vantage studio. You can close this tab.</p>");
      if (err || c) {
        clearTimeout(timer);
        if (err) reject(new Error(`sign-in failed: ${err}`));
        else resolve(c!);
      }
    });
    console.log("Opening the browser to sign in to YouTube. If it doesn't open, visit:\n" + url + "\n");
    exec(process.platform === "win32" ? `start "" "${url}"` : `open "${url}"`);
  });
  server.close();
  const { tokens } = await client.getToken(code);
  saveToken(tokens);
  client.setCredentials(tokens);
  return client;
}

export async function youtubeAuth(): Promise<OAuth2Client> {
  const token = readToken();
  if (token?.refresh_token) {
    const client = loadClient();
    client.setCredentials(token);
    try {
      await client.getAccessToken();
      return client;
    } catch {
      console.log("Saved YouTube sign-in expired or was revoked; signing in again.");
    }
  }
  return signIn();
}

/* ---------------------------------------------------------------- time */

/** "YYYY-MM-DD HH:MM" wall-clock in `tz` → ISO UTC. */
export function zonedToUtc(local: string, tz: string): string {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/);
  if (!m) throw new Error(`--at must look like "2026-12-07 09:00" (got "${local}")`);
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const want = Date.UTC(y, mo - 1, d, h, mi);
  let guess = want;
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
        .formatToParts(new Date(guess))
        .map((x) => [x.type, x.value]),
    );
    const seen = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
    guess += want - seen;
  }
  return new Date(guess).toISOString();
}

/* ---------------------------------------------------------------- upload */

interface Published {
  youtube?: { videoId: string; url: string; privacy: string; publishAt: string | null; uploadedAt: string; title: string };
  instagram?: { mediaId: string; url: string; uploadedAt: string };
}

async function publishYouTube(briefId: string, flags: Record<string, string>) {
  const p = briefPaths(briefId);
  const script = readJson(p.script, VideoScript);
  const mp4 = path.join(p.build, "final.mp4");
  if (!fs.existsSync(mp4)) throw new Error("build/final.mp4 missing — run `npm run build -- " + briefId + "` first");

  const publishedFile = path.join(path.dirname(p.script), "published.json");
  const published: Published = fs.existsSync(publishedFile) ? JSON.parse(fs.readFileSync(publishedFile, "utf8")) : {};
  if (published.youtube && flags.force !== "true") {
    throw new Error(`already uploaded to YouTube: ${published.youtube.url} (pass --force to upload again)`);
  }

  const title = script.captions.youtubeTitle.includes("#Shorts") ? script.captions.youtubeTitle : `${script.captions.youtubeTitle} #Shorts`;
  if (title.length > 100) throw new Error(`YouTube title is ${title.length} chars; max 100`);
  const description = `${script.captions.youtubeDescription}\n\n${script.hashtags.join(" ")}`;
  const tags = script.hashtags.map((h) => h.replace(/^#/, ""));
  const publishAt = flags.at ? zonedToUtc(flags.at, env.SLOT_TIMEZONE) : null;
  if (publishAt && Date.parse(publishAt) < Date.now() + 15 * 60_000) throw new Error(`--at must be at least 15 minutes in the future (${flags.at} ${env.SLOT_TIMEZONE})`);
  const privacy = publishAt ? "private" : (flags.privacy ?? "private");
  if (!["private", "unlisted", "public"].includes(privacy)) throw new Error("--privacy must be private, unlisted or public");

  console.log(`YouTube upload — ${briefId}`);
  console.log(`  file:        ${mp4} (${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB)`);
  console.log(`  title:       ${title}`);
  console.log(`  privacy:     ${privacy}${publishAt ? `, goes public at ${flags.at} ${env.SLOT_TIMEZONE} (${publishAt})` : ""}`);
  console.log(`  tags:        ${tags.join(", ")}`);
  console.log(`  synthetic:   yes (AI voice)`);
  if (flags["dry-run"] === "true") {
    console.log("\n--- description ---\n" + description + "\n-------------------\n(dry run: nothing uploaded)");
    return;
  }

  const auth = await youtubeAuth();
  const yt = youtube({ version: "v3", auth });
  const size = fs.statSync(mp4).size;
  let lastPct = -1;
  const res = await yt.videos.insert(
    {
      part: ["snippet", "status"],
      notifySubscribers: true,
      requestBody: {
        snippet: { title, description, tags, categoryId: "27", defaultLanguage: "en", defaultAudioLanguage: "en" },
        status: {
          privacyStatus: privacy,
          ...(publishAt ? { publishAt } : {}),
          selfDeclaredMadeForKids: false,
          containsSyntheticMedia: true,
        },
      },
      media: { mimeType: "video/mp4", body: fs.createReadStream(mp4) },
    },
    {
      onUploadProgress: (e: { bytesRead: number }) => {
        const pct = Math.floor((e.bytesRead / size) * 100);
        if (pct >= lastPct + 10) {
          lastPct = pct;
          process.stdout.write(`  upload ${pct}%\r`);
        }
      },
    },
  );

  const id = res.data.id!;
  const actual = res.data.status?.privacyStatus ?? privacy;
  published.youtube = { videoId: id, url: `https://youtube.com/shorts/${id}`, privacy: actual, publishAt, uploadedAt: new Date().toISOString(), title };
  writeJson(publishedFile, published);
  markStep(briefId, "publish-youtube", actual === "public" || publishAt ? "posted" : undefined);

  console.log(`\n✓ uploaded: ${published.youtube.url}  (privacy: ${actual})`);
  console.log(`  Studio:   https://studio.youtube.com/video/${id}/edit`);
  if (actual !== privacy) console.log(`  note: YouTube set it to ${actual} (unaudited API project) — make it public in Studio.`);
}

/** Instagram caption: the script's caption, "link in bio" instead of a dead URL, then hashtags. */
function instagramCaption(script: VideoScript): string {
  const text = script.captions.instagram.replace(/\s*[—-]\s*vantageprep\.dev\.?$/i, ", link in bio.").replace(/https?:\/\/\S+/g, "link in bio");
  return `${text}\n\n${script.hashtags.join(" ")}`;
}

async function publishInstagram(briefId: string, flags: Record<string, string>) {
  const p = briefPaths(briefId);
  const script = readJson(p.script, VideoScript);
  const mp4 = path.join(p.build, "final.mp4");
  if (!fs.existsSync(mp4)) throw new Error("build/final.mp4 missing — run `npm run build -- " + briefId + "` first");
  const publishedFile = path.join(path.dirname(p.script), "published.json");
  const published: Published = fs.existsSync(publishedFile) ? JSON.parse(fs.readFileSync(publishedFile, "utf8")) : {};
  if (published.instagram && flags.force !== "true") throw new Error(`already posted to Instagram: ${published.instagram.url} (pass --force to post again)`);

  const auth = instagramAuth();
  const account = await instagramAccount(auth);
  const caption = instagramCaption(script);
  const coverMs = flags.cover ? Number(flags.cover) : 2500; // hook frame
  console.log(`Instagram Reel — ${briefId}`);
  console.log(`  account:   @${account.username} (${account.media_count} posts)`);
  console.log(`  file:      ${mp4} (${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB)`);
  console.log(`  cover:     frame at ${(coverMs / 1000).toFixed(1)}s`);
  console.log("--- caption ---\n" + caption + "\n---------------");
  if (flags["dry-run"] === "true") {
    console.log("(dry run: nothing posted)");
    return;
  }
  const res = await publishReel(auth, { file: mp4, caption, coverMs, onProgress: (m) => console.log("  " + m) });
  published.instagram = { mediaId: res.mediaId, url: res.permalink, uploadedAt: new Date().toISOString() };
  writeJson(publishedFile, published);
  markStep(briefId, "publish-instagram", "posted");
  console.log(`\n✓ posted: ${res.permalink}`);
  console.log("  Reminder: the API can't set Instagram's AI label. Open the Reel → ⋯ → Edit → Advanced settings → AI label.");
}

async function main() {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  const briefId = assertBrief(rest[0]);
  if (flags.youtube !== "true" && flags.instagram !== "true") throw new Error("pick a platform: --youtube and/or --instagram");
  if (flags.youtube === "true") await publishYouTube(briefId, flags);
  if (flags.instagram === "true") await publishInstagram(briefId, flags);
}

if (require.main === module) {
  main().catch((e) => {
    console.error("✗ " + (e instanceof Error ? e.message : String(e)));
    process.exit(1);
  });
}
