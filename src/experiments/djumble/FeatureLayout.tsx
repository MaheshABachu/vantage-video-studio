import type React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, easeOut, theme } from "./theme";

type Props = {
  readonly step: string;
  readonly title: string;
  readonly description: string;
  readonly children: React.ReactNode;
};

// Shared layout for feature scenes: copy on the left, product visual on the right.
export const FeatureLayout: React.FC<Props> = ({
  step,
  title,
  description,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bg,
        fontFamily: theme.font,
        color: theme.ink,
        flexDirection: "row",
        alignItems: "center",
        padding: "100px 120px",
        gap: 90,
      }}
    >
      <div
        style={{
          width: 640,
          flexShrink: 0,
          opacity: interpolate(frame, [0, 0.6 * fps], [0, 1], clamp),
          translate: interpolate(
            frame,
            [0, 0.8 * fps],
            ["0px 40px", "0px 0px"],
            {
              ...clamp,
              easing: easeOut,
            },
          ),
        }}
      >
        <div
          style={{
            display: "inline-block",
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: theme.primary,
            backgroundColor: theme.primarySoft,
            padding: "10px 22px",
            borderRadius: 999,
            marginBottom: 36,
          }}
        >
          {step}
        </div>
        <div
          style={{
            fontSize: 84,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
            marginBottom: 32,
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 40, lineHeight: 1.35, color: theme.muted }}>
          {description}
        </div>
      </div>
      <div
        style={{
          flex: 1,
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: interpolate(frame, [0.2 * fps, 0.8 * fps], [0, 1], clamp),
          scale: interpolate(frame, [0.2 * fps, 1 * fps], [0.94, 1], {
            ...clamp,
            easing: easeOut,
          }),
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const Card: React.FC<{
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    style={{
      backgroundColor: theme.surface,
      borderRadius: 28,
      border: `2px solid ${theme.line}`,
      boxShadow: "0 30px 80px rgba(40, 24, 120, 0.12)",
      padding: 40,
      ...style,
    }}
  >
    {children}
  </div>
);
