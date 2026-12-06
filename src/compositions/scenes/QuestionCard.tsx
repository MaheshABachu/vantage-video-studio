import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { withAlpha } from "../brand/theme";
import { Tag } from "../components/Card";
import { DifficultyPill } from "../components/DifficultyPill";
import { enter, SAFE } from "../short/layout";
import type { QuestionView } from "../short/props";

/** One question, big: rank, difficulty, title, topics, frequency bar counting up. */
export const QuestionCard: React.FC<{ question: QuestionView; hue: string }> = ({ question: q, hue }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { p, fonts } = useBrand();
  const t = enter(frame, fps);
  const fill = interpolate(frame, [10, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });

  return (
    <AbsoluteFill style={{ top: SAFE.contentTop, height: SAFE.contentH, bottom: "auto", padding: `0 ${SAFE.x}px`, justifyContent: "center" }}>
      <div
        style={{
          background: p.surface,
          border: `2px solid ${withAlpha(hue, 0.55)}`,
          borderRadius: 40,
          padding: 56,
          boxShadow: `0 0 120px ${withAlpha(hue, 0.18)}`,
          opacity: t,
          transform: `scale(${interpolate(t, [0, 1], [0.92, 1])})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 34,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24 }}>
          {q.rank !== null ? (
            <span style={{ fontFamily: fonts.mono, fontWeight: 600, fontSize: 64, color: hue, letterSpacing: "-0.03em" }}>#{q.rank}</span>
          ) : null}
          {q.difficulty ? <DifficultyPill difficulty={q.difficulty} style={{ transform: "scale(1.35)", transformOrigin: "center" }} /> : null}
        </div>
        <div style={{ fontFamily: fonts.ui, fontWeight: 800, fontSize: q.title.length > 34 ? 70 : 84, lineHeight: 1.05, letterSpacing: "-0.03em", color: p.text }}>{q.title}</div>
        {q.topics.length ? (
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
            {q.topics.slice(0, 6).map((topic) => (
              <Tag key={topic} style={{ fontSize: 32, padding: "8px 20px" }}>
                {topic}
              </Tag>
            ))}
          </div>
        ) : null}
        {q.frequency !== null ? (
          <div style={{ display: "flex", alignItems: "center", alignSelf: "stretch", gap: 28 }}>
            <div style={{ flex: 1, height: 16, borderRadius: 999, background: p.surface2, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${q.frequency * fill}%`, borderRadius: 999, background: hue }} />
            </div>
            <span style={{ fontFamily: fonts.mono, fontWeight: 600, fontSize: 60, color: p.text, fontVariantNumeric: "tabular-nums" }}>{(q.frequency * fill).toFixed(1)}%</span>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
