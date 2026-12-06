/**
 * Builds <ShortVideo> input props from a brief and mirrors its media into public/briefs/<id>/
 * (gitignored) so Remotion can load them with staticFile() — in renders and in the Studio.
 *
 *   npx tsx pipeline/props.ts <brief-id>        → writes build/props.json
 */
import fs from "node:fs";
import path from "node:path";
import type { CaptionWord, QuestionView, SceneView, ShortVideoProps, TimedScene } from "../src/compositions/short/props";
import { assertBrief, briefPaths, parseArgs, readJson, writeJson } from "./brief";
import { CaptureMeta } from "./capture";
import { paths } from "./config";
import { DataFile, VideoScript, type Fact } from "./types";
import { SceneTimings } from "./steps/03-tts";

export const publicDir = (briefId: string) => path.join(paths.root, "public", "briefs", briefId);
const publicPath = (briefId: string, file: string) => `briefs/${briefId}/${file}`;

/** Copies audio + prepared images into public/briefs/<id>/ (only when changed). */
export function syncPublic(briefId: string) {
  const p = briefPaths(briefId);
  const dest = publicDir(briefId);
  fs.mkdirSync(path.join(dest, "images"), { recursive: true });
  const copy = (src: string, to: string) => {
    if (!fs.existsSync(src)) return;
    if (fs.existsSync(to) && fs.statSync(to).mtimeMs >= fs.statSync(src).mtimeMs && fs.statSync(to).size === fs.statSync(src).size) return;
    fs.copyFileSync(src, to);
  };
  copy(path.join(p.build, "audio.wav"), path.join(dest, "audio.wav"));
  const imgDir = path.join(p.build, "images");
  if (fs.existsSync(imgDir)) for (const f of fs.readdirSync(imgDir)) copy(path.join(imgDir, f), path.join(dest, "images", f));
}

function question(facts: Map<string, Fact>, titleId: string): QuestionView {
  const base = titleId.replace(/\.title$/, "");
  const get = (k: string) => facts.get(`${base}.${k}`)?.value;
  const rankMatch = base.match(/(\d+)$/);
  const diff = String(get("difficulty") ?? "").toLowerCase();
  const freq = get("frequency");
  const topics = get("topics");
  return {
    rank: rankMatch ? Number(rankMatch[1]) : null,
    title: String(facts.get(titleId)?.value ?? titleId),
    difficulty: diff === "easy" || diff === "medium" || diff === "hard" ? diff : null,
    frequency: freq === undefined || freq === "" ? null : Number(freq),
    topics: topics ? String(topics).split(/,\s*/).filter(Boolean) : [],
  };
}

export function buildProps(briefId: string, opts: { allowMissingAudio?: boolean } = {}): ShortVideoProps {
  const p = briefPaths(briefId);
  const script = readJson(p.script, VideoScript);
  const data = readJson(p.data, DataFile);
  const facts = new Map(data.facts.map((f) => [f.id, f]));
  const timingsFile = path.join(p.build, "scene-timings.json");
  const captionsFile = path.join(p.build, "captions.json");
  const hasAudio = fs.existsSync(timingsFile) && fs.existsSync(path.join(p.build, "audio.wav"));
  if (!hasAudio && !opts.allowMissingAudio) throw new Error("no voice yet — run 03-tts");

  const views: SceneView[] = script.scenes.map((sc): SceneView => {
    switch (sc.type) {
      case "hook":
        return { type: "hook", text: sc.text };
      case "captureFocus": {
        const meta = readJson(path.join(p.captures, `${sc.captureId}.json`), CaptureMeta);
        return {
          type: "captureFocus",
          capture: { src: publicPath(briefId, `images/${sc.captureId}.png`), width: meta.image.w, height: meta.image.h, focus: meta.focus.map((f) => ({ description: f.description, box: f.box })) },
          focusIndex: sc.focusIndex ?? null,
          caption: sc.caption ?? null,
        };
      }
      case "statCallout":
        return {
          type: "statCallout",
          stats: sc.factIds.map((id, i) => {
            const f = facts.get(id)!;
            return { id, label: sc.labels?.[i] ?? f.label, value: f.value };
          }),
        };
      case "rankedList":
        return { type: "rankedList", title: sc.title, questions: sc.factIds.map((id) => question(facts, id)) };
      case "questionCard":
        return { type: "questionCard", question: question(facts, sc.factIds[0]) };
      case "priceCompare":
        return {
          type: "priceCompare",
          prices: sc.factIds.map((id, i) => ({ id, label: sc.labels[i], value: facts.get(id)!.value })),
          note: sc.note ?? null,
        };
      case "adCard":
        return { type: "adCard", headline: sc.headline, subline: sc.subline ?? null };
    }
  });

  let scenes: TimedScene[];
  let totalSec: number;
  if (hasAudio) {
    const t = readJson(timingsFile, SceneTimings);
    scenes = views.map((scene, i) => ({ scene, startSec: t.scenes[i].startSec, endSec: t.scenes[i].endSec }));
    totalSec = t.totalSec;
  } else {
    // Silent preview: estimate from word counts (~2.6 words/s, ≥2.2s per scene).
    let at = 0;
    scenes = views.map((scene, i) => {
      const words = (script.sceneNarration[i] ?? "").split(/\s+/).filter(Boolean).length;
      const d = Math.max(2.2, words / 2.6 + 0.3);
      const s = { scene, startSec: at, endSec: at + d };
      at += d;
      return s;
    });
    totalSec = at + 1;
  }

  const captions: CaptionWord[] = fs.existsSync(captionsFile)
    ? (JSON.parse(fs.readFileSync(captionsFile, "utf8")) as CaptionWord[]).map(({ text, startMs, endMs, pageBreakAfter }) => ({ text, startMs, endMs, pageBreakAfter }))
    : [];

  return {
    briefId,
    title: script.title,
    theme: script.theme,
    company: script.company ?? null,
    scenes,
    totalSec,
    audio: hasAudio ? publicPath(briefId, "audio.wav") : null,
    captions,
  };
}

if (require.main === module) {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  try {
    const id = assertBrief(rest[0]);
    syncPublic(id);
    const props = buildProps(id, { allowMissingAudio: flags.silent === "true" });
    const out = path.join(briefPaths(id).build, "props.json");
    writeJson(out, props);
    console.log(out);
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
