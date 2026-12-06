import { describe, expect, it } from "vitest";
import { zonedToUtc } from "../pipeline/publish";
import { alignToScript } from "../pipeline/steps/04-transcribe";

describe("zonedToUtc (publish scheduling)", () => {
  it("handles standard time (CST, UTC-6)", () => {
    expect(zonedToUtc("2026-12-07 09:00", "America/Chicago")).toBe("2026-12-07T15:00:00.000Z");
  });

  it("handles daylight time (CDT, UTC-5)", () => {
    expect(zonedToUtc("2026-07-07 09:00", "America/Chicago")).toBe("2026-07-07T14:00:00.000Z");
  });

  it("rejects malformed input", () => {
    expect(() => zonedToUtc("tomorrow 9am", "America/Chicago")).toThrow();
  });
});

describe("alignToScript (captions use script text with Whisper timing)", () => {
  const w = (text: string, startMs: number) => ({ text: ` ${text}`, startMs, endMs: startMs + 200, confidence: 0.9 });

  it("keeps script spelling and takes Whisper's timing for matched words", () => {
    const { words } = alignToScript(["Two", "Sum", "is", "number", "one."], [w("Two", 0), w("Sum", 250), w("is", 500), w("number", 700), w("one", 950)]);
    expect(words.map((x) => x.text.trim())).toEqual(["Two", "Sum", "is", "number", "one."]);
    expect(words[3].startMs).toBe(700);
  });

  it("reports words Whisper heard differently", () => {
    const { mismatches } = alignToScript(["Two", "Sum"], [w("To", 0), w("Sum", 250)]);
    expect(mismatches.join(" ")).toMatch(/Two/);
  });

  it("interpolates timing for a script word Whisper missed", () => {
    const { words } = alignToScript(["Array", "leads", "today"], [w("Array", 0), w("today", 1000)]);
    expect(words).toHaveLength(3);
    expect(words[1].startMs).toBeGreaterThan(0);
    expect(words[1].startMs).toBeLessThan(1000);
  });
});
