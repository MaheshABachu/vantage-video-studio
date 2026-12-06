import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { withAlpha } from "../brand/theme";
import { SAFE } from "../short/layout";
import type { CaptionWord } from "../short/props";

const MAX_WORDS = 4;

/** Pages of ≤4 words; a page also ends at sentence ends and scene ends (pageBreakAfter). */
function paginate(words: CaptionWord[]): CaptionWord[][] {
  const pages: CaptionWord[][] = [];
  let cur: CaptionWord[] = [];
  for (const w of words) {
    cur.push(w);
    const sentenceEnd = /[.!?]["')]?$/.test(w.text.trim());
    if (cur.length >= MAX_WORDS || sentenceEnd || w.pageBreakAfter) {
      pages.push(cur);
      cur = [];
    }
  }
  if (cur.length) pages.push(cur);
  return pages;
}

/** Word-by-word captions in the brand font; the spoken word lights up in the accent hue. */
export const Captions: React.FC<{ captions: CaptionWord[]; hue: string }> = ({ captions, hue }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { p, fonts } = useBrand();
  const pages = useMemo(() => paginate(captions), [captions]);
  const ms = (frame / fps) * 1000;

  const page = pages.find((pg, i) => {
    const start = pg[0].startMs;
    const next = pages[i + 1]?.[0].startMs ?? Infinity;
    const end = Math.min(next, pg[pg.length - 1].endMs + 700);
    return ms >= start && ms < end;
  });
  if (!page) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: (1080 - SAFE.captionMaxW) / 2,
        top: SAFE.captionTop,
        width: SAFE.captionMaxW,
        maxHeight: SAFE.captionBottom - SAFE.captionTop,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          fontFamily: fonts.ui,
          fontWeight: 800,
          fontSize: 62,
          lineHeight: 1.18,
          letterSpacing: "-0.01em",
          textAlign: "center",
          padding: "14px 26px",
          borderRadius: 22,
          background: withAlpha(p.bg.length === 7 ? p.bg : "#000000", 0.72),
          color: p.text,
        }}
      >
        {page.map((w, i) => {
          const active = ms >= w.startMs && ms < (page[i + 1]?.startMs ?? w.endMs + 700);
          return (
            <span key={`${w.startMs}-${i}`} style={{ color: active ? hue : p.text, whiteSpace: "pre-wrap" }}>
              {i === 0 ? w.text.trimStart() : w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
