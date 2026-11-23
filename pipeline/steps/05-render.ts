/**
 * Step 05 — render. <ShortVideo> with props from pipeline/props.ts → build/final.mp4 (H.264 + AAC).
 * The bundle is made once per run and shared by every brief (see build.ts).
 *
 * Skipped when final.mp4 exists and was rendered from identical props (build/render.json holds the hash).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { briefPaths, markStep, writeJson } from "../brief";
import { paths } from "../config";
import { buildProps, syncPublic } from "../props";

export const COMPOSITION_ID = "ShortVideo";

let bundled: Promise<string> | null = null;

/** Bundles the Remotion project once (call after syncPublic for every brief in the run). */
export function getBundle(): Promise<string> {
  if (!bundled) {
    console.log("bundling Remotion project…");
    bundled = bundle({ entryPoint: path.join(paths.root, "src", "index.ts"), publicDir: path.join(paths.root, "public") });
  }
  return bundled;
}

/** Media must be in public/ before bundling. */
export function prepareRender(briefId: string) {
  syncPublic(briefId);
}

export async function render(briefId: string, opts: { force?: boolean } = {}) {
  const p = briefPaths(briefId);
  const props = buildProps(briefId);
  const out = path.join(p.build, "final.mp4");
  const meta = path.join(p.build, "render.json");
  const mediaStamp = ["audio.wav", "captions.json", ...fs.readdirSync(path.join(p.build, "images")).map((f) => `images/${f}`)]
    .map((f) => path.join(p.build, f))
    .filter((f) => fs.existsSync(f))
    .map((f) => `${f}:${fs.statSync(f).size}:${fs.statSync(f).mtimeMs}`);
  const srcStamp = fs
    .readdirSync(path.join(paths.root, "src", "compositions"), { recursive: true })
    .map(String)
    .filter((f) => /\.(tsx?|json)$/.test(f))
    .sort()
    .map((f) => fs.statSync(path.join(paths.root, "src", "compositions", f)).mtimeMs);
  const hash = crypto.createHash("sha1").update(JSON.stringify([props, mediaStamp, srcStamp])).digest("hex");
  if (!opts.force && fs.existsSync(out) && fs.existsSync(meta) && JSON.parse(fs.readFileSync(meta, "utf8")).hash === hash) {
    console.log("skip  final.mp4 is up to date");
    markStep(briefId, "05-render", "rendered");
    return out;
  }

  const serveUrl = await getBundle();
  const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps: props });
  const t = Date.now();
  let last = -1;
  await renderMedia({
    serveUrl,
    composition,
    inputProps: props,
    codec: "h264",
    audioCodec: "aac",
    outputLocation: out,
    crf: 18,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (pct !== last) {
        last = pct;
        process.stdout.write(`  render ${pct}%\r`);
      }
    },
  });
  writeJson(meta, { hash, renderedAt: new Date().toISOString(), durationSec: composition.durationInFrames / composition.fps, seconds: Math.round((Date.now() - t) / 1000) });
  markStep(briefId, "05-render", "rendered");
  console.log(`final.mp4: ${(composition.durationInFrames / composition.fps).toFixed(1)}s video in ${Math.round((Date.now() - t) / 1000)}s`);
  return out;
}
