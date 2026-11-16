import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, Difficulty, diffColors, easeOut, theme } from "./theme";

// Dark backdrop with faint grid + slow-drifting accent glow.
export const Backdrop: React.FC<{ glow?: number }> = ({ glow = 1 }) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 40) * 60;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${theme.line}33 1px, transparent 1px), linear-gradient(90deg, ${theme.line}33 1px, transparent 1px)`,
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse at 50% 45%, black 20%, transparent 75%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${50 + drift / 20}% ${38 + drift / 30}%, rgba(124,140,248,${0.22 * glow}) 0%, transparent 55%)`,
        }}
      />
    </AbsoluteFill>
  );
};

export const SearchIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 40,
  color = theme.ink,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="11" cy="11" r="7" stroke={color} strokeWidth="2.4" />
    <path d="M20 20l-4-4" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

// "🔍 Vantage" wordmark, as in the site header.
export const Wordmark: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: size * 0.35,
      fontFamily: theme.font,
      fontWeight: 700,
      fontSize: size,
      color: theme.ink,
      letterSpacing: -0.5,
    }}
  >
    <SearchIcon size={size * 0.9} />
    Vantage
  </div>
);

// White rounded icon with black "Uber" — matches the company picker on the site.
export const UberTile: React.FC<{ size?: number }> = ({ size = 120 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.24,
      backgroundColor: "#fff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      color: "#000",
      fontFamily: theme.font,
      fontWeight: 600,
      fontSize: size * 0.3,
      letterSpacing: -0.5,
    }}
  >
    Uber
  </div>
);

// Generic company icon: colored rounded square + glyph (no real logos).
export type Company = { name: string; bg: string; fg: string; glyph: string };

export const companies: Company[] = [
  { name: "Meta", bg: "#fff", fg: "#0866FF", glyph: "∞" },
  { name: "Apple", bg: "#2A2725", fg: "#fff", glyph: "A" },
  { name: "Amazon", bg: "#FF6A00", fg: "#fff", glyph: "a" },
  { name: "Netflix", bg: "#141414", fg: "#E50914", glyph: "N" },
  { name: "Google", bg: "#fff", fg: "#4285F4", glyph: "G" },
  { name: "Microsoft", bg: "#fff", fg: "#F25022", glyph: "▦" },
  { name: "Nvidia", bg: "#76B900", fg: "#fff", glyph: "N" },
  { name: "Databricks", bg: "#FF3621", fg: "#fff", glyph: "◈" },
  { name: "OpenAI", bg: "#2A2725", fg: "#fff", glyph: "✺" },
  { name: "Uber", bg: "#fff", fg: "#000", glyph: "Uber" },
  { name: "Airbnb", bg: "#211F1D", fg: "#FF5A5F", glyph: "A" },
  { name: "Stripe", bg: "#635BFF", fg: "#fff", glyph: "S" },
  { name: "LinkedIn", bg: "#0A66C2", fg: "#fff", glyph: "in" },
  { name: "Bloomberg", bg: "#000", fg: "#fff", glyph: "B" },
  { name: "TikTok", bg: "#000", fg: "#fff", glyph: "♪" },
  { name: "Salesforce", bg: "#00A1E0", fg: "#fff", glyph: "☁" },
];

export const CompanyIcon: React.FC<{ c: Company; size?: number }> = ({
  c,
  size = 44,
}) => (
  <div
    style={{
      width: size,
      height: size,
      flexShrink: 0,
      borderRadius: size * 0.24,
      backgroundColor: c.bg,
      color: c.fg,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: theme.font,
      fontWeight: 800,
      fontSize: c.glyph.length > 2 ? size * 0.3 : size * 0.58,
      letterSpacing: -0.5,
    }}
  >
    {c.glyph}
  </div>
);

export const Pill: React.FC<{ difficulty: Difficulty; scale?: number }> = ({
  difficulty,
  scale = 1,
}) => {
  const c = diffColors[difficulty];
  return (
    <div
      style={{
        display: "inline-flex",
        padding: `${10 * scale}px ${24 * scale}px`,
        borderRadius: 999,
        backgroundColor: c.bg,
        color: c.fg,
        fontFamily: theme.font,
        fontWeight: 600,
        fontSize: 34 * scale,
      }}
    >
      {difficulty}
    </div>
  );
};

// Frequency bar + mono percentage, styled like the site's list rows.
export const FreqBar: React.FC<{
  value: number; // 0..100
  progress: number; // 0..1 animation
  width?: number;
  big?: boolean;
}> = ({ value, progress, width = 420, big = false }) => {
  const shown = value * progress;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
      <div
        style={{
          width,
          height: big ? 18 : 12,
          borderRadius: 999,
          backgroundColor: theme.surface2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${shown}%`,
            height: "100%",
            borderRadius: 999,
            backgroundColor: theme.accent,
            boxShadow: `0 0 24px ${theme.accent}`,
          }}
        />
      </div>
      <div
        style={{
          fontFamily: theme.mono,
          fontSize: big ? 56 : 40,
          fontWeight: 600,
          color: theme.ink,
          minWidth: big ? 220 : 160,
        }}
      >
        {shown.toFixed(1)}%
      </div>
    </div>
  );
};

export const TopicChip: React.FC<{ label: string; appear: number }> = ({
  label,
  appear,
}) => (
  <div
    style={{
      padding: "10px 22px",
      borderRadius: 14,
      border: `2px solid ${theme.line}`,
      backgroundColor: theme.surface2,
      color: theme.muted,
      fontFamily: theme.font,
      fontSize: 32,
      opacity: appear,
      transform: `translateY(${(1 - appear) * 20}px)`,
    }}
  >
    {label}
  </div>
);

// Staggered word-by-word pop for headlines.
export const PopText: React.FC<{
  text: string;
  delay?: number;
  size?: number;
  color?: string;
  highlight?: string[];
  weight?: number;
  highlightColor?: string;
}> = ({
  text,
  delay = 0,
  size = 96,
  color = theme.ink,
  highlight = [],
  weight = 800,
  highlightColor = theme.accent,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: size * 0.28,
        fontFamily: theme.font,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: -1.5,
        textAlign: "center",
      }}
    >
      {words.map((w, i) => {
        const s = spring({
          frame: frame - delay - i * 3,
          fps,
          config: { damping: 14, stiffness: 180 },
        });
        const hl = highlight.includes(w.replace(/[^\w#?]/g, ""));
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: s,
              transform: `translateY(${(1 - s) * 40}px) scale(${0.8 + s * 0.2})`,
              color: hl ? highlightColor : color,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

export const fadeIn = (frame: number, start: number, dur = 15) =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: easeOut });
