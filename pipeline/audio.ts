/** Minimal PCM WAV helpers (mono float32 in memory, 16-bit PCM on disk). No ffmpeg needed. */
import fs from "node:fs";
import path from "node:path";

export interface Pcm {
  sampleRate: number;
  samples: Float32Array;
}

export function writeWav(file: string, { sampleRate, samples }: Pcm) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(s < 0 ? s * 0x8000 : s * 0x7fff), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([header, data]));
}

/** Reads a 16-bit PCM or 32-bit float WAV (mono, or the first channel of multi-channel). */
export function readWav(file: string): Pcm {
  const buf = fs.readFileSync(file);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error(`${file}: not a WAV`);
  let off = 12;
  let fmt: { format: number; channels: number; sampleRate: number; bits: number } | null = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const body = off + 8;
    if (id === "fmt ") {
      fmt = { format: buf.readUInt16LE(body), channels: buf.readUInt16LE(body + 2), sampleRate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) };
    } else if (id === "data") {
      if (!fmt) throw new Error(`${file}: data before fmt`);
      const bytes = fmt.bits / 8;
      const frames = Math.floor(size / (bytes * fmt.channels));
      const samples = new Float32Array(frames);
      for (let i = 0; i < frames; i++) {
        const p = body + i * bytes * fmt.channels;
        samples[i] = fmt.format === 3 && fmt.bits === 32 ? buf.readFloatLE(p) : buf.readInt16LE(p) / 0x8000;
      }
      return { sampleRate: fmt.sampleRate, samples };
    }
    off = body + size + (size % 2);
  }
  throw new Error(`${file}: no data chunk`);
}

export const silence = (sampleRate: number, seconds: number): Float32Array => new Float32Array(Math.max(0, Math.round(sampleRate * seconds)));

export function concat(parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** Linear resample (good enough for speech → 16 kHz Whisper input). */
export function resample({ sampleRate, samples }: Pcm, to: number): Pcm {
  if (sampleRate === to) return { sampleRate, samples };
  const ratio = sampleRate / to;
  const n = Math.floor(samples.length / ratio);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i * ratio;
    const i0 = Math.floor(x);
    const i1 = Math.min(i0 + 1, samples.length - 1);
    out[i] = samples[i0] + (samples[i1] - samples[i0]) * (x - i0);
  }
  return { sampleRate: to, samples: out };
}

/** Trims leading/trailing near-silence (Kokoro pads each clip a little). */
export function trimSilence(samples: Float32Array, sampleRate: number, threshold = 0.004, keepSec = 0.04): Float32Array {
  let a = 0;
  let b = samples.length - 1;
  while (a < b && Math.abs(samples[a]) < threshold) a++;
  while (b > a && Math.abs(samples[b]) < threshold) b--;
  const keep = Math.round(keepSec * sampleRate);
  return samples.slice(Math.max(0, a - keep), Math.min(samples.length, b + keep + 1));
}

/** Scales so the peak sits at `peak` (keeps voices at a consistent level across briefs). */
export function normalizePeak(samples: Float32Array, peak = 0.89): Float32Array {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  if (max === 0) return samples;
  const g = peak / max;
  return samples.map((s) => s * g);
}
