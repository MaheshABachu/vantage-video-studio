/**
 * Step 03 — voice. Synthesizes each scene's narration with Kokoro, so scene lengths come from the audio,
 * then joins them with short gaps.
 *
 *   npx tsx pipeline/steps/03-tts.ts <brief-id> [--force]
 *
 * Writes build/audio.wav (24 kHz mono) and build/scene-timings.json. Per-scene clips are cached in
 * build/tts/ keyed by text + voice + speed, so editing one line only re-synthesizes that scene.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { concat, normalizePeak, readWav, silence, trimSilence, writeWav } from "../audio";
import { assertBrief, briefPaths, markError, markStep, parseArgs, readJson, writeJson } from "../brief";
import { env } from "../config";
import { KOKORO_DTYPE, KOKORO_MODEL, speakable, synthesize } from "../providers/tts";
import { VideoScript } from "../types";

export const LEAD_IN_SEC = 0.35; // silence before the first word (hook visuals land first)
export const GAP_SEC = 0.15; // between scenes
export const MIN_SCENE_SEC = 2.2; // short lines still get time on screen
export const AD_HOLD_SEC = 1.6; // end card stays up after the last word
export const MAX_TOTAL_SEC = 89;

export const SceneTimings = z.object({
  voice: z.string(),
  speed: z.number(),
  sampleRate: z.number(),
  totalSec: z.number(),
  scenes: z.array(
    z.object({
      index: z.number(),
      type: z.string(),
      /** When this scene starts on screen (s). Scene i ends where scene i+1 starts. */
      startSec: z.number(),
      endSec: z.number(),
      /** Voice for this scene: [voiceStartSec, voiceEndSec] within audio.wav. */
      voiceStartSec: z.number(),
      voiceEndSec: z.number(),
      text: z.string(),
    }),
  ),
});
export type SceneTimings = z.infer<typeof SceneTimings>;

const key = (text: string, voice: string, speed: number) =>
  crypto.createHash("sha1").update(JSON.stringify([KOKORO_MODEL, KOKORO_DTYPE, speakable(text), voice, speed])).digest("hex").slice(0, 12);

export async function tts(briefId: string, opts: { force?: boolean } = {}) {
  const p = briefPaths(briefId);
  const script = readJson(p.script, VideoScript);
  const voice = env.TTS_VOICE;
  const speed = env.TTS_SPEED;
  const ttsDir = path.join(p.build, "tts");
  fs.mkdirSync(ttsDir, { recursive: true });

  const clips: Float32Array[] = [];
  let sampleRate = 24_000;
  for (const [i, text] of script.sceneNarration.entries()) {
    if (!text.trim()) {
      clips.push(new Float32Array(0));
      continue;
    }
    const file = path.join(ttsDir, `scene-${String(i).padStart(2, "0")}-${key(text, voice, speed)}.wav`);
    if (!opts.force && fs.existsSync(file)) {
      const pcm = readWav(file);
      sampleRate = pcm.sampleRate;
      clips.push(pcm.samples);
      console.log(`skip  scene ${i} (cached)`);
      continue;
    }
    const t = Date.now();
    const pcm = await synthesize(text, voice, speed);
    sampleRate = pcm.sampleRate;
    const trimmed = trimSilence(pcm.samples, sampleRate);
    // Drop stale clips for this scene index.
    for (const old of fs.readdirSync(ttsDir)) if (old.startsWith(`scene-${String(i).padStart(2, "0")}-`)) fs.rmSync(path.join(ttsDir, old));
    writeWav(file, { sampleRate, samples: trimmed });
    clips.push(trimmed);
    console.log(`voice scene ${i}: ${(trimmed.length / sampleRate).toFixed(2)}s (${((Date.now() - t) / 1000).toFixed(0)}s)`);
  }

  // Lay out: lead-in, then each clip followed by enough silence for the gap / minimum scene length.
  const parts: Float32Array[] = [silence(sampleRate, LEAD_IN_SEC)];
  const scenes: SceneTimings["scenes"] = [];
  let cursor = LEAD_IN_SEC;
  script.scenes.forEach((sc, i) => {
    const clip = clips[i];
    const voiceSec = clip.length / sampleRate;
    const isLast = i === script.scenes.length - 1;
    const startSec = i === 0 ? 0 : cursor;
    const voiceStartSec = cursor;
    const voiceEndSec = cursor + voiceSec;
    const tail = isLast ? AD_HOLD_SEC : Math.max(GAP_SEC, MIN_SCENE_SEC - voiceSec);
    parts.push(clip, silence(sampleRate, tail));
    cursor = voiceEndSec + tail;
    scenes.push({ index: i, type: sc.type, startSec: round(startSec), endSec: round(cursor), voiceStartSec: round(voiceStartSec), voiceEndSec: round(voiceEndSec), text: script.sceneNarration[i] });
  });

  const samples = normalizePeak(concat(parts));
  const totalSec = samples.length / sampleRate;
  if (totalSec > MAX_TOTAL_SEC) throw new Error(`voice is ${totalSec.toFixed(1)}s; videos are capped at ${MAX_TOTAL_SEC}s — shorten the narration`);
  scenes[scenes.length - 1].endSec = round(totalSec);

  writeWav(path.join(p.build, "audio.wav"), { sampleRate, samples });
  const timings: SceneTimings = { voice, speed, sampleRate, totalSec: round(totalSec), scenes };
  writeJson(path.join(p.build, "scene-timings.json"), timings);
  markStep(briefId, "03-tts");
  console.log(`audio.wav: ${totalSec.toFixed(1)}s, voice ${voice} @ ${speed}x`);
  return timings;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

if (require.main === module) {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  const id = rest[0];
  tts(assertBrief(id), { force: flags.force === "true" }).catch((e) => {
    console.error(e.message);
    if (id) markError(id, `03-tts: ${e.message}`);
    process.exit(1);
  });
}
