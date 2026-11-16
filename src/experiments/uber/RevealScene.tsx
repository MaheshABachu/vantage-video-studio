import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Backdrop, fadeIn, FreqBar, Pill, PopText, TopicChip } from "./components";
import { clamp, easeOut, theme } from "./theme";

const REVEAL = 84; // frame the #1 question is unmasked

const Confetti: React.FC<{ t: number }> = ({ t }) => {
  if (t <= 0) return null;
  const colors = [theme.accent, theme.easy, theme.med, theme.hard, theme.ink];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {new Array(60).fill(0).map((_, i) => {
        const angle = random(`a${i}`) * Math.PI * 2;
        const speed = 18 + random(`s${i}`) * 26;
        const x = 540 + Math.cos(angle) * speed * t;
        const y = 900 + Math.sin(angle) * speed * t + 0.45 * t * t;
        const size = 12 + random(`z${i}`) * 16;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size * 0.5,
              backgroundColor: colors[i % colors.length],
              transform: `rotate(${t * 12 + i * 30}deg)`,
              opacity: interpolate(t, [40, 70], [1, 0], clamp),
              borderRadius: 3,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const RevealScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const t = frame - REVEAL;
  const revealed = t >= 0;

  // Tension: card trembles harder as reveal approaches.
  const tension = interpolate(frame, [36, REVEAL], [0, 1], clamp);
  const shake = revealed ? 0 : Math.sin(frame * 2.7) * tension * 12;
  const blur = revealed ? interpolate(t, [0, 8], [26, 0], clamp) : 26;

  const pop = spring({ frame: t, fps, config: { damping: 9, stiffness: 200 } });
  const flash = interpolate(t, [0, 3, 14], [0, 0.85, 0], clamp);
  const card = spring({ frame: frame - 24, fps, config: { damping: 16 } });
  const bar = interpolate(t, [10, 44], [0, 1], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill>
      <Backdrop glow={revealed ? 1.8 : 0.5 + tension * 0.6} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: "0 80px",
          gap: 56,
          fontFamily: theme.font,
        }}
      >
        <div style={{ minHeight: 300, display: "flex", alignItems: "center" }}>
          {revealed ? (
            <div
              style={{
                fontFamily: theme.mono,
                fontWeight: 800,
                fontSize: 300,
                lineHeight: 1,
                color: theme.accent,
                transform: `scale(${interpolate(pop, [0, 1], [3, 1])})`,
                opacity: Math.min(1, pop * 2),
                textShadow: `0 0 120px ${theme.accent}`,
              }}
            >
              #1
            </div>
          ) : (
            <PopText
              text="And the #1 most asked Uber question is…"
              size={92}
              highlight={["#1"]}
            />
          )}
        </div>

        <div
          style={{
            width: 920,
            padding: "52px 52px 56px",
            borderRadius: 36,
            backgroundColor: theme.surface,
            border: `3px solid ${revealed ? theme.accent : theme.line}`,
            display: "flex",
            flexDirection: "column",
            gap: 30,
            opacity: card,
            transform: `translate(${shake}px, ${(1 - card) * 160}px) rotate(${shake * 0.15}deg) scale(${revealed ? 1 + (1 - pop) * 0.06 : 1})`,
            boxShadow: revealed
              ? `0 0 90px ${theme.accent}66`
              : "0 30px 80px rgba(0,0,0,0.5)",
          }}
        >
          <div style={{ display: "flex", filter: `blur(${blur * 0.5}px)` }}>
            <Pill difficulty="Medium" />
          </div>
          <div
            style={{
              fontSize: 80,
              fontWeight: 800,
              color: theme.ink,
              lineHeight: 1.08,
              letterSpacing: -1,
              filter: `blur(${blur}px)`,
            }}
          >
            First Unique Number
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              filter: `blur(${blur * 0.6}px)`,
            }}
          >
            {["Array", "Data Stream", "Design", "Hash Table", "Queue"].map((tp) => (
              <TopicChip key={tp} label={tp} appear={1} />
            ))}
          </div>
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 32, color: theme.muted, marginBottom: 14 }}>
              Frequency
            </div>
            <FreqBar value={100} progress={revealed ? bar : 0} width={520} big />
          </div>
        </div>

        <div
          style={{
            minHeight: 120,
            textAlign: "center",
            opacity: fadeIn(frame, REVEAL + 46),
            transform: `translateY(${(1 - fadeIn(frame, REVEAL + 46)) * 30}px)`,
          }}
        >
          <div style={{ fontSize: 52, fontWeight: 700, color: theme.ink }}>
            Showed up at <span style={{ color: theme.accent }}>100%</span> frequency.
          </div>
          <div style={{ fontSize: 42, color: theme.muted, marginTop: 12 }}>
            Key idea: Queue + Hash Map → O(1) lookups
          </div>
        </div>
      </AbsoluteFill>

      <Confetti t={t} />
      <AbsoluteFill style={{ backgroundColor: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};
