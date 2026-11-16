import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Backdrop, fadeIn, FreqBar, Pill, TopicChip } from "./components";
import { clamp, Difficulty, easeOut, theme } from "./theme";

export type RankProps = {
  readonly rank: number;
  readonly title: string;
  readonly difficulty: Difficulty;
  readonly topics: string[];
  readonly freq: number;
  readonly hint: string;
};

// One countdown slot: rank number slams in, card rises, bar fills, hint lands.
export const RankScene: React.FC<RankProps> = ({
  rank,
  title,
  difficulty,
  topics,
  freq,
  hint,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slam = spring({ frame, fps, config: { damping: 11, stiffness: 220 } });
  const numScale = interpolate(slam, [0, 1], [2.6, 1]);
  const shake =
    frame > 4 && frame < 14 ? Math.sin(frame * 3.1) * (14 - frame) * 1.6 : 0;

  const card = spring({ frame: frame - 14, fps, config: { damping: 16 } });
  const bar = interpolate(frame, [30, 62], [0, 1], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: "0 80px",
          gap: 60,
          fontFamily: theme.font,
          transform: `translateX(${shake}px)`,
        }}
      >
        <div
          style={{
            fontFamily: theme.mono,
            fontWeight: 800,
            fontSize: 300,
            lineHeight: 1,
            color: theme.accent,
            opacity: Math.min(1, slam * 1.5),
            transform: `scale(${numScale})`,
            textShadow: `0 0 80px ${theme.accent}88`,
          }}
        >
          #{rank}
        </div>

        <div
          style={{
            width: 920,
            padding: "52px 52px 56px",
            borderRadius: 36,
            backgroundColor: theme.surface,
            border: `2px solid ${theme.line}`,
            display: "flex",
            flexDirection: "column",
            gap: 30,
            opacity: card,
            transform: `translateY(${(1 - card) * 160}px)`,
            boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
          }}
        >
          <div style={{ display: "flex" }}>
            <Pill difficulty={difficulty} />
          </div>
          <div
            style={{
              fontSize: 72,
              fontWeight: 700,
              color: theme.ink,
              lineHeight: 1.1,
              letterSpacing: -1,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {topics.map((t, i) => (
              <TopicChip key={t} label={t} appear={fadeIn(frame, 26 + i * 4, 10)} />
            ))}
          </div>
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 32, color: theme.muted, marginBottom: 14 }}>
              Frequency
            </div>
            <FreqBar value={freq} progress={bar} width={560} />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "22px 36px",
            borderRadius: 20,
            backgroundColor: theme.accentSoft,
            border: `2px solid ${theme.accent}55`,
            opacity: fadeIn(frame, 66),
            transform: `translateY(${(1 - fadeIn(frame, 66)) * 30}px)`,
          }}
        >
          <div
            style={{
              fontSize: 40,
              fontWeight: 700,
              color: theme.accent,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            Key idea:
          </div>
          <div style={{ fontSize: 44, fontWeight: 600, color: theme.ink }}>
            {hint}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
