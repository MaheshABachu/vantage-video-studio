/**
 * Kokoro-82M text-to-speech on CPU via kokoro-js (onnx-community/Kokoro-82M-v1.0-ONNX, q8).
 * The model is loaded once per process and reused.
 */
import type { KokoroTTS as KokoroType } from "kokoro-js";
import type { Pcm } from "../audio";

export const KOKORO_MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
export const KOKORO_DTYPE = "q8";

let loading: Promise<KokoroType> | null = null;

export function loadTts(): Promise<KokoroType> {
  if (!loading) {
    loading = (async () => {
      const { KokoroTTS } = await import("kokoro-js");
      return KokoroTTS.from_pretrained(KOKORO_MODEL, { dtype: KOKORO_DTYPE, device: "cpu" });
    })();
  }
  return loading;
}

export async function listVoices(): Promise<string[]> {
  const tts = await loadTts();
  return Object.keys((tts as unknown as { voices: Record<string, unknown> }).voices ?? {});
}

/**
 * Rewrites narration so it is spoken the way a viewer expects. Captions keep the original text.
 *   vantageprep.dev → "vantageprep dot dev", 57.9% → "57.9 percent", #2 → "number 2", strips emoji.
 */
export function speakable(text: string): string {
  return text
    .replace(/vantageprep\.dev/gi, "vantageprep dot dev")
    .replace(/(\d)\s*%/g, "$1 percent")
    .replace(/#(\d+)/g, "number $1")
    .replace(/\s+[—–]\s+/g, ", ")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function synthesize(text: string, voice: string, speed: number): Promise<Pcm> {
  const tts = await loadTts();
  // kokoro-js types the voice as a union of its built-in ids.
  const audio = await tts.generate(speakable(text), { voice: voice as never, speed });
  return { sampleRate: audio.sampling_rate, samples: audio.audio as Float32Array };
}
