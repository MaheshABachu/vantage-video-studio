import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { DifficultyPill } from "../components/DifficultyPill";
import { FrequencyBar } from "../components/FrequencyBar";
import { enter, SAFE } from "../short/layout";
import type { QuestionView } from "../short/props";

/** A Vantage-style ranked question list (card + rows), rebuilt natively so it's crisp at 1080p. */
export const RankedList: React.FC<{ title: string; questions: QuestionView[]; hue: string }> = ({ title, questions, hue }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { p, fonts } = useBrand();
  const card = enter(frame, fps);
  // Spread row entrances over the first ~60% of the scene so they land while being read out.
  const step = Math.max(5, Math.min(26, Math.floor((durationInFrames * 0.6) / Math.max(1, questions.length))));
  const big = questions.length <= 5;

  return (
    <AbsoluteFill style={{ top: SAFE.contentTop, height: SAFE.contentH, bottom: "auto", padding: `0 ${SAFE.x}px`, justifyContent: "center" }}>
      <div
        style={{
          background: p.surface,
          border: `2px solid ${p.border}`,
          borderRadius: 34,
          padding: "40px 40px 24px",
          opacity: card,
          transform: `translateY(${interpolate(card, [0, 1], [40, 0])}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, fontFamily: fonts.ui, fontWeight: 800, fontSize: 52, letterSpacing: "-0.02em", color: p.text, marginBottom: 22 }}>
          <span style={{ width: 16, height: 16, borderRadius: 999, background: hue, flexShrink: 0 }} />
          {title}
        </div>
        {questions.map((q, i) => {
          const t = enter(frame, fps, 8 + i * step, 18);
          const fill = interpolate(frame, [8 + i * step, 8 + i * step + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                padding: big ? "26px 0" : "18px 0",
                borderTop: `2px solid ${p.border}`,
                opacity: t,
                transform: `translateX(${interpolate(t, [0, 1], [60, 0])}px)`,
              }}
            >
              <span style={{ fontFamily: fonts.mono, fontWeight: 600, fontSize: 44, color: i === 0 ? hue : p.textFaint, width: 50, flexShrink: 0 }}>{q.rank ?? i + 1}</span>
              <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                <span style={{ fontFamily: fonts.ui, fontWeight: 650, fontSize: big ? 44 : 38, lineHeight: 1.12, color: p.text }}>{q.title}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  {q.difficulty ? <DifficultyPill difficulty={q.difficulty} /> : null}
                  {q.frequency !== null ? <FrequencyBar value={q.frequency} hue={hue} progress={fill} width={190} /> : null}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
