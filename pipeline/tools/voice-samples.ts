/**
 * Renders the same short narration in several Kokoro voices so you can pick TTS_VOICE.
 *   npx tsx pipeline/tools/voice-samples.ts [--voices=af_heart,am_michael] [--speed=1.0]
 * Output: out/voices/<voice>.wav
 */
import path from "node:path";
import { normalizePeak, writeWav } from "../audio";
import { parseArgs } from "../brief";
import { paths } from "../config";
import { synthesize } from "../providers/tts";

const DEFAULT_VOICES = ["af_heart", "af_bella", "af_nicole", "am_michael", "am_fenrir", "bm_george"];
const TEXT =
  "Amazon's interview list just changed. One question is surging, and it's now number two. " +
  "Two Sum is still number one. Then Maximum Coins From K Consecutive Bags, and Longest Substring Without Repeating Characters. " +
  "Amazon has 171 questions reported in the last 30 days, and 57.9 percent of them are Medium. " +
  "Try Vantage free for 3 days at vantageprep.dev.";

(async () => {
  const { flags } = parseArgs(process.argv.slice(2));
  const voices = flags.voices ? flags.voices.split(",") : DEFAULT_VOICES;
  const speed = flags.speed ? Number(flags.speed) : 1;
  const outDir = path.join(paths.root, "out", "voices");
  for (const v of voices) {
    const t = Date.now();
    const pcm = await synthesize(TEXT, v, speed);
    const file = path.join(outDir, `${v}.wav`);
    writeWav(file, { ...pcm, samples: normalizePeak(pcm.samples) });
    console.log(`${v.padEnd(11)} ${(pcm.samples.length / pcm.sampleRate).toFixed(1)}s  (${((Date.now() - t) / 1000).toFixed(0)}s to render) → out/voices/${v}.wav`);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
