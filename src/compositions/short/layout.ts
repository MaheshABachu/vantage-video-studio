import { interpolate, spring } from "remotion";
import type { FactView } from "./props";

/**
 * 1080×1920 safe zones. Captions stay out of the bottom ~20% and the right ~15% (platform UI).
 */
export const SAFE = {
  x: 60,
  contentTop: 250,
  contentW: 960,
  contentH: 1000,
  captionTop: 1300,
  captionMaxW: 840, // 60 → 900, clear of the right rail (x > 918)
  captionBottom: 1500, // above the bottom 20% (y > 1536)
};

/** Spring-in progress for a scene's local frame. */
export function enter(frame: number, fps: number, delay = 0, damping = 18) {
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.7, stiffness: 140 } });
}

/** 1 → 0 over the last `frames` frames of a scene. */
export function exitFade(frame: number, duration: number, frames = 7) {
  return interpolate(frame, [duration - frames, duration], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}

const decimalsOf = (v: string | number) => {
  const s = String(v);
  const i = s.indexOf(".");
  return i < 0 ? 0 : s.length - i - 1;
};

const isPercent = (f: FactView) => /(^|[._-])(pct|percent|frequency|freq[a-z0-9_]*)($|[._-])/i.test(f.id) || /%/.test(f.label);

/** Display string for a fact value at count-up progress t (0..1). */
export function formatFact(f: FactView, t = 1): string {
  if (typeof f.value !== "number" && !/^-?\d+(\.\d+)?$/.test(String(f.value))) return String(f.value);
  const target = Number(f.value);
  const d = decimalsOf(f.value);
  const v = target * t;
  const s = d > 0 ? v.toFixed(d) : Math.round(v).toLocaleString("en-US");
  return isPercent(f) ? `${s}%` : s;
}
