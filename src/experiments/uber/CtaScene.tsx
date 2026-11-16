import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop, fadeIn, PopText, SearchIcon, Wordmark } from "./components";
import { theme } from "./theme";

export const UberCtaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const url = "vantageprep.dev";
  const typed = url.slice(0, Math.max(0, Math.floor((frame - 34) / 2)));
  const bar = spring({ frame: frame - 28, fps, config: { damping: 15 } });
  const glow = 0.5 + Math.sin(frame / 6) * 0.5;

  return (
    <AbsoluteFill>
      <Backdrop glow={1.2} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          padding: "0 80px",
          gap: 64,
          fontFamily: theme.font,
        }}
      >
        <PopText
          text="Company Tagged, Cheaper than Ever"
          size={88}
          highlight={["Cheaper"]}
        />

        <div
          style={{
            width: 900,
            height: 130,
            borderRadius: 28,
            backgroundColor: theme.surface,
            border: `3px solid ${theme.accent}`,
            display: "flex",
            alignItems: "center",
            gap: 30,
            padding: "0 40px",
            opacity: bar,
            transform: `scale(${0.85 + bar * 0.15})`,
            boxShadow: `0 0 ${40 + glow * 50}px ${theme.accent}77`,
          }}
        >
          <SearchIcon size={52} color={theme.accent} />
          <div style={{ fontFamily: theme.mono, fontSize: 60, color: theme.ink, fontWeight: 600 }}>
            {typed}
            {Math.floor(frame / 8) % 2 === 0 ? (
              <span style={{ color: theme.accent }}>|</span>
            ) : null}
          </div>
        </div>

        <div
          style={{
            fontSize: 46,
            color: theme.muted,
            textAlign: "center",
            opacity: fadeIn(frame, 70),
            lineHeight: 1.3,
          }}
        >
          Meta, Google, Amazon, OpenAI + more.
          <br />
          <span style={{ color: theme.ink, fontWeight: 700 }}>Follow for the next company.</span>
        </div>

        <div style={{ opacity: fadeIn(frame, 10), marginTop: 30 }}>
          <Wordmark size={56} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
