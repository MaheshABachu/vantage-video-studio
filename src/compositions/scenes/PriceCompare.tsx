import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { withAlpha } from "../brand/theme";
import { enter, SAFE } from "../short/layout";
import type { FactView } from "../short/props";

/** Old price (struck through once it lands) → new price, big and in the video hue. Centered. */
export const PriceCompare: React.FC<{ prices: FactView[]; note: string | null; hue: string }> = ({ prices, note, hue }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: D } = useVideoConfig();
  // Paced to the narration: old price on entry, slash after "…a month" (~42%), new price on "Vantage" (~84%); tuned to the standard price line.
  const tStrike = Math.round(D * 0.42);
  const tNew = Math.round(D * 0.84);
  const { p, fonts } = useBrand();
  const [from, to] = prices;
  const a = enter(frame, fps);
  const strike = interpolate(frame, [tStrike, tStrike + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  const b = enter(frame, fps, tNew, 14);
  const n = enter(frame, fps, 10);
  const rise = (t: number, d = 40) => `translateY(${interpolate(t, [0, 1], [d, 0])}px)`;

  const label = (text: string, color: string) => (
    <div style={{ fontFamily: fonts.ui, fontWeight: 700, fontSize: 50, color, letterSpacing: "-0.01em" }}>{text}</div>
  );

  return (
    <AbsoluteFill
      style={{ top: SAFE.contentTop, height: SAFE.contentH, bottom: "auto", padding: `0 ${SAFE.x}px`, justifyContent: "center", alignItems: "center", textAlign: "center", gap: 64 }}
    >
      <div style={{ opacity: interpolate(a, [0, 1], [0, 1]) * interpolate(strike, [0, 1], [1, 0.7]), transform: rise(a) }}>
        {label(from.label, p.textDim)}
        <div style={{ position: "relative", display: "inline-block", marginTop: 10 }}>
          <span style={{ fontFamily: fonts.mono, fontWeight: 600, fontSize: 124, lineHeight: 1, letterSpacing: "-0.04em", color: p.text }}>{String(from.value)}</span>
          <div
            style={{
              position: "absolute",
              left: -16,
              top: "50%",
              marginTop: -6,
              height: 12,
              width: `calc((100% + 32px) * ${strike})`,
              borderRadius: 999,
              background: p.red,
              transform: "rotate(-3deg)",
              transformOrigin: "left center",
            }}
          />
        </div>
      </div>
      <div style={{ opacity: b, transform: `${rise(b, 60)} scale(${interpolate(b, [0, 1], [0.9, 1])})` }}>
        {label(to.label, p.text)}
        <div
          style={{
            marginTop: 10,
            fontFamily: fonts.mono,
            fontWeight: 600,
            fontSize: 168,
            lineHeight: 1,
            letterSpacing: "-0.04em",
            color: hue,
            textShadow: `0 0 80px ${withAlpha(hue, 0.35)}`,
          }}
        >
          {String(to.value)}
        </div>
      </div>
      {note ? <div style={{ fontFamily: fonts.ui, fontWeight: 500, fontSize: 30, color: p.textFaint, opacity: n, maxWidth: SAFE.contentW }}>{note}</div> : null}
    </AbsoluteFill>
  );
};
