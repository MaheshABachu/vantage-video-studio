/**
 * Step 04 — captions. Transcribes build/audio.wav with local whisper.cpp (word timestamps), then
 * aligns the result to the script so captions show the script's exact wording (question titles,
 * brand names, numbers) with Whisper's timing.
 *
 *   npx tsx pipeline/steps/04-transcribe.ts <brief-id> [--force]
 *
 * Writes build/captions.json (Caption[] from @remotion/captions) and build/transcript-check.txt
 * (words Whisper heard differently from the script — a quick way to catch mispronunciations).
 * whisper.cpp + the model are installed once into .cache/whisper (gitignored).
 */
import fs from "node:fs";
import path from "node:path";
import type { Caption } from "@remotion/captions";
import { downloadWhisperModel, installWhisperCpp, toCaptions, transcribe } from "@remotion/install-whisper-cpp";
import { readWav, resample, writeWav } from "../audio";
import { assertBrief, briefPaths, markError, markStep, parseArgs, readJson, writeJson } from "../brief";
import { paths } from "../config";
import { VideoScript } from "../types";
import { SceneTimings } from "./03-tts";

export const WHISPER_VERSION = "1.5.5";
export const WHISPER_MODEL = "small.en";
const WHISPER_DIR = path.join(paths.root, ".cache", "whisper");

export async function ensureWhisper() {
  const cwd = process.cwd();
  fs.mkdirSync(path.dirname(WHISPER_DIR), { recursive: true });
  // installWhisperCpp downloads its zip into the cwd on Windows; keep that inside .cache.
  process.chdir(path.dirname(WHISPER_DIR));
  try {
    await installWhisperCpp({ to: WHISPER_DIR, version: WHISPER_VERSION, printOutput: false });
    await downloadWhisperModel({ model: WHISPER_MODEL, folder: WHISPER_DIR, printOutput: false });
  } finally {
    process.chdir(cwd);
  }
}

/** Lowercase alphanumerics only: "2,344" → "2344", "Two-Sum." → "twosum". */
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

interface Word {
  text: string; // as it should be displayed (with leading space)
  startMs: number;
  endMs: number;
  confidence: number | null;
}

/**
 * Needleman–Wunsch alignment of script words to Whisper words. Matched script words take the Whisper
 * timing; substitutions take the substituted word's timing; script words Whisper missed are
 * interpolated between neighbours.
 */
export function alignToScript(scriptWords: string[], heard: Word[]): { words: Word[]; mismatches: string[] } {
  const a = scriptWords.map(norm);
  const b = heard.map((h) => norm(h.text));
  const n = a.length;
  const m = b.length;
  const GAP = -1;
  const score = (i: number, j: number) => (a[i] === b[j] ? 2 : a[i] && b[j] && (a[i].startsWith(b[j]) || b[j].startsWith(a[i])) ? 0.5 : -1);
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) dp[i][0] = i * GAP;
  for (let j = 1; j <= m; j++) dp[0][j] = j * GAP;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) dp[i][j] = Math.max(dp[i - 1][j - 1] + score(i - 1, j - 1), dp[i - 1][j] + GAP, dp[i][j - 1] + GAP);

  const match: (number | null)[] = new Array(n).fill(null);
  const mismatches: string[] = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (dp[i][j] === dp[i - 1][j - 1] + score(i - 1, j - 1)) {
      match[i - 1] = j - 1;
      if (a[i - 1] !== b[j - 1]) mismatches.push(`script "${scriptWords[i - 1]}" ← heard "${heard[j - 1].text.trim()}"`);
      i--;
      j--;
    } else if (dp[i][j] === dp[i - 1][j] + GAP) {
      mismatches.push(`script "${scriptWords[i - 1]}" ← not heard`);
      i--;
    } else {
      mismatches.push(`extra heard "${heard[j - 1].text.trim()}"`);
      j--;
    }
  }
  while (i > 0) mismatches.push(`script "${scriptWords[--i]}" ← not heard`);

  const words: Word[] = scriptWords.map((w, k) => {
    const h = match[k] !== null ? heard[match[k]!] : null;
    return { text: ` ${w}`, startMs: h ? h.startMs : NaN, endMs: h ? h.endMs : NaN, confidence: h ? h.confidence : null };
  });
  // Interpolate gaps.
  for (let k = 0; k < words.length; k++) {
    if (!Number.isNaN(words[k].startMs)) continue;
    let r = k;
    while (r < words.length && Number.isNaN(words[r].startMs)) r++;
    let from = k > 0 ? words[k - 1].endMs : 0;
    const to = r < words.length ? words[r].startMs : from + 400 * (r - k);
    // No gap to fill (Whisper folded these words into the previous one, e.g. "52.2" spanning
    // "52.2 percent"): share the previous word's span instead.
    if (k > 0 && to - from < 120 * (r - k)) {
      const prev = words[k - 1];
      const split = Math.round(prev.startMs + (prev.endMs - prev.startMs) * 0.55);
      prev.endMs = split;
      from = split;
    }
    const step = (to - from) / (r - k);
    for (let q = k; q < r; q++) {
      words[q].startMs = Math.round(from + step * (q - k));
      words[q].endMs = Math.round(from + step * (q - k + 1));
    }
    k = r - 1;
  }
  // Keep timings monotonic.
  for (let k = 1; k < words.length; k++) {
    if (words[k].startMs < words[k - 1].endMs) words[k].startMs = words[k - 1].endMs;
    if (words[k].endMs < words[k].startMs) words[k].endMs = words[k].startMs;
  }
  return { words, mismatches: mismatches.reverse() };
}

export async function transcribeBrief(briefId: string, opts: { force?: boolean } = {}) {
  const p = briefPaths(briefId);
  const out = path.join(p.build, "captions.json");
  const audio = path.join(p.build, "audio.wav");
  const timingsFile = path.join(p.build, "scene-timings.json");
  if (!fs.existsSync(audio)) throw new Error("build/audio.wav missing — run 03-tts first");
  if (!opts.force && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(audio).mtimeMs) {
    console.log("skip  captions.json is newer than audio.wav");
    markStep(briefId, "04-transcribe");
    return;
  }
  const script = readJson(p.script, VideoScript);
  const timings = readJson(timingsFile, SceneTimings);

  await ensureWhisper();
  const wav16 = path.join(p.build, "audio-16k.wav");
  writeWav(wav16, resample(readWav(audio), 16_000));

  const t = Date.now();
  const res = await transcribe({
    inputPath: wav16,
    whisperPath: WHISPER_DIR,
    whisperCppVersion: WHISPER_VERSION,
    model: WHISPER_MODEL,
    modelFolder: WHISPER_DIR,
    tokenLevelTimestamps: true,
    splitOnWord: true,
    printOutput: false,
    language: "en",
  });
  fs.rmSync(wav16, { force: true });
  const { captions: raw } = toCaptions({ whisperCppOutput: res });
  const heard: Word[] = [];
  for (const c of raw) {
    if (!c.text.trim() || /^\s*\[.*\]\s*$/.test(c.text)) continue; // [BLANK_AUDIO] etc.
    // "57.9%" is two spoken words ("57.9", "percent"); split so it lines up with the script.
    const m = c.text.match(/^(s*)(.*d)%([.,!?]?)$/);
    if (m) {
      const mid = Math.round((c.startMs + c.endMs) / 2);
      heard.push({ text: m[1] + m[2], startMs: c.startMs, endMs: mid, confidence: c.confidence });
      heard.push({ text: ` percent${m[3]}`, startMs: mid, endMs: c.endMs, confidence: c.confidence });
    } else heard.push({ text: c.text, startMs: c.startMs, endMs: c.endMs, confidence: c.confidence });
  }
  console.log(`whisper: ${heard.length} words in ${((Date.now() - t) / 1000).toFixed(0)}s`);

  // Align scene by scene (each scene's words to what was heard during its voice window) so one bad
  // stretch can't shift every later caption.
  // Each heard word belongs to exactly one scene: the one whose voice window is nearest its midpoint.
  const sceneOf = (ms: number) => {
    let best = 0;
    let bestD = Infinity;
    timings.scenes.forEach((sc, k) => {
      const d = ms < sc.voiceStartSec * 1000 ? sc.voiceStartSec * 1000 - ms : ms > sc.voiceEndSec * 1000 ? ms - sc.voiceEndSec * 1000 : 0;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    return best;
  };
  const captions: Caption[] = [];
  const report: string[] = [];
  timings.scenes.forEach((sc, idx) => {
    // Captions show URLs the way they're typed ("vantageprep dot dev" → "vantageprep.dev").
    const text = (script.sceneNarration[idx] ?? "").replace(/\b([a-z0-9-]+) dot (dev|com|io|ai|org)\b/gi, "$1.$2");
    const scriptWords = text.split(/\s+/).filter(Boolean);
    if (!scriptWords.length) return;
    const window = heard.filter((h) => sceneOf((h.startMs + h.endMs) / 2) === idx);
    const { words, mismatches } = alignToScript(scriptWords, window);
    if (mismatches.length) report.push(`scene ${idx}:\n${mismatches.map((m) => `  ${m}`).join("\n")}`);
    words.forEach((w, k) => {
      const startMs = Math.max(w.startMs, sc.voiceStartSec * 1000);
      captions.push({
        text: w.text,
        startMs,
        endMs: Math.max(startMs, w.endMs),
        timestampMs: Math.round((startMs + w.endMs) / 2),
        confidence: w.confidence,
        pageBreakAfter: k === words.length - 1 ? true : undefined,
      });
    });
  });

  writeJson(out, captions);
  fs.writeFileSync(
    path.join(p.build, "transcript-check.txt"),
    report.length ? `Whisper heard these differently from the script (captions use the script text):\n\n${report.join("\n\n")}\n` : "Whisper heard every script word as written.\n",
  );
  markStep(briefId, "04-transcribe");
  console.log(`captions.json: ${captions.length} words; ${report.length ? `${report.length} scene(s) with differences → build/transcript-check.txt` : "transcript matches script"}`);
}

if (require.main === module) {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  const id = rest[0];
  transcribeBrief(assertBrief(id), { force: flags.force === "true" }).catch((e) => {
    console.error(e.message);
    if (id) markError(id, `04-transcribe: ${e.message}`);
    process.exit(1);
  });
}
