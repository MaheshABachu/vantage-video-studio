import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { enter, formatFact, SAFE } from "../short/layout";
import type { FactView } from "../short/props";

/** 1–3 big monospace numbers that count up, each with its label. */
export const StatCallout: React.FC<{ stats: FactView[]; hue: string }> = ({ stats, hue }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { p, fonts } = useBrand();
  const size = stats.length === 1 ? 210 : stats.length === 2 ? 168 : 132;

  return (
    <AbsoluteFill style={{ top: SAFE.contentTop, height: SAFE.contentH, bottom: "auto", padding: `0 ${SAFE.x}px`, justifyContent: "center", alignItems: "center", textAlign: "center", gap: stats.length === 1 ? 0 : 70 }}>
      {stats.map((f, i) => {
        const t = enter(frame, fps, i * 10, 20);
        const count = interpolate(frame, [i * 10, i * 10 + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
        return (
          <div key={f.id} style={{ opacity: t, transform: `translateY(${interpolate(t, [0, 1], [50, 0])}px)` }}>
            <div
              style={{
                fontFamily: fonts.mono,
                fontWeight: 600,
                fontSize: size,
                lineHeight: 1,
                letterSpacing: "-0.04em",
                fontVariantNumeric: "tabular-nums",
                color: i === 0 ? hue : p.text,
              }}
            >
              {formatFact(f, count).split(".").map((part, k) => (k === 0 ? part : <React.Fragment key={k}><span style={{ margin: "0 -0.22em" }}>.</span>{part}</React.Fragment>))}
            </div>
            <div style={{ marginTop: 18, fontFamily: fonts.ui, fontWeight: 600, fontSize: 46, lineHeight: 1.2, color: p.textDim, maxWidth: SAFE.contentW }}>{f.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
