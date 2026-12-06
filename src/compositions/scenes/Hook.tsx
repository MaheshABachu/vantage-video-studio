import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { withAlpha } from "../brand/theme";
import { enter, SAFE } from "../short/layout";

/** Big hook text in the brand heading font, revealed word by word, with the company chip above. */
export const Hook: React.FC<{ text: string; company: string | null; hue: string }> = ({ text, company, hue }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { p, fonts } = useBrand();
  const words = text.split(/\s+/).filter(Boolean);
  const chip = enter(frame, fps);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center", padding: `0 ${SAFE.x}px`, top: SAFE.contentTop, height: SAFE.contentH, bottom: "auto" }}>
      {company ? (
        <div
          style={{
            alignSelf: "center",
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "14px 30px",
            borderRadius: 999,
            border: `2px solid ${withAlpha(hue, 0.5)}`,
            background: withAlpha(hue, 0.12),
            color: p.text,
            fontFamily: fonts.ui,
            fontWeight: 700,
            fontSize: 44,
            marginBottom: 48,
            opacity: chip,
            transform: `translateY(${interpolate(chip, [0, 1], [24, 0])}px)`,
          }}
        >
          <span style={{ width: 18, height: 18, borderRadius: 999, background: hue }} />
          {company}
        </div>
      ) : null}
      <div style={{ fontFamily: fonts.ui, fontWeight: 800, fontSize: words.length > 7 ? 92 : 112, lineHeight: 1.04, letterSpacing: "-0.035em", color: p.text }}>
        {words.map((w, i) => {
          const t = enter(frame, fps, 4 + i * 3, 14);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                margin: "0 0.12em",
                opacity: t,
                transform: `translateY(${interpolate(t, [0, 1], [40, 0])}px)`,
                color: /\d/.test(w) ? hue : undefined,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
