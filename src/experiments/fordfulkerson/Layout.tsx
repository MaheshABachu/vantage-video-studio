import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, easeOut, ff } from "./theme";

// Fades and lifts its children in at `at` seconds into the scene.
export const Reveal: React.FC<{
  at: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ at, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        opacity: interpolate(frame, [at * fps, (at + 0.5) * fps], [0, 1], clamp),
        translate: interpolate(
          frame,
          [at * fps, (at + 0.7) * fps],
          ["0px 24px", "0px 0px"],
          { ...clamp, easing: easeOut },
        ),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const Bullet: React.FC<{
  at: number;
  children: React.ReactNode;
  color?: string;
}> = ({ at, children, color = ff.flow }) => (
  <Reveal
    at={at}
    style={{ display: "flex", gap: 22, alignItems: "baseline", marginTop: 26 }}
  >
    <div
      style={{
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: color,
        flexShrink: 0,
        translate: "0px -6px",
      }}
    />
    <div>{children}</div>
  </Reveal>
);

// Inline math, set in a serif italic face.
export const M: React.FC<{ children: React.ReactNode; color?: string }> = ({
  children,
  color,
}) => (
  <span
    style={{
      fontFamily: ff.math,
      fontStyle: "italic",
      color,
      paddingRight: "0.12em",
    }}
  >
    {children}
  </span>
);

export const FormulaBox: React.FC<{
  at: number;
  children: React.ReactNode;
  color?: string;
  fontSize?: number;
}> = ({ at, children, color = ff.cap, fontSize = 46 }) => (
  <Reveal
    at={at}
    style={{
      marginTop: 36,
      padding: "24px 32px",
      borderRadius: 20,
      border: `3px solid ${color}`,
      backgroundColor: ff.panel,
      fontFamily: ff.math,
      fontSize,
      textAlign: "center",
    }}
  >
    {children}
  </Reveal>
);

// Text on the left, a visual on the right.
export const SplitScene: React.FC<{
  kicker: string;
  title: string;
  children: React.ReactNode;
  visual: React.ReactNode;
}> = ({ kicker, title, children, visual }) => (
  <AbsoluteFill
    style={{
      backgroundColor: ff.bg,
      fontFamily: ff.font,
      color: ff.ink,
      flexDirection: "row",
      alignItems: "center",
      padding: "90px 100px",
      gap: 60,
    }}
  >
    <div style={{ width: 800, flexShrink: 0 }}>
      <Reveal at={0}>
        <div
          style={{
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: ff.flow,
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            fontSize: 84,
            fontWeight: 800,
            letterSpacing: -2,
            lineHeight: 1.05,
            marginTop: 14,
          }}
        >
          {title}
        </div>
      </Reveal>
      <div style={{ fontSize: 42, lineHeight: 1.3, color: ff.ink }}>
        {children}
      </div>
    </div>
    <div
      style={{
        flex: 1,
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {visual}
    </div>
  </AbsoluteFill>
);

export const useSec = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

// 0..1 progress between two times (seconds), eased.
export const prog = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { ...clamp, easing: easeOut });

export const Caption: React.FC<{
  children: React.ReactNode;
  color?: string;
  opacity?: number;
}> = ({ children, color = ff.ink, opacity = 1 }) => (
  <div
    style={{
      fontSize: 40,
      fontWeight: 600,
      color,
      opacity,
      textAlign: "center",
      minHeight: 56,
    }}
  >
    {children}
  </div>
);
