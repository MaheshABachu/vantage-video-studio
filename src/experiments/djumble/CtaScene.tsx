import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, easeOut, theme } from "./theme";

export const CtaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.primary,
        fontFamily: theme.font,
        color: "white",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: 50,
      }}
    >
      <div
        style={{
          fontSize: 110,
          fontWeight: 800,
          letterSpacing: -3,
          lineHeight: 1.05,
          opacity: interpolate(frame, [0.2 * fps, 0.8 * fps], [0, 1], clamp),
          translate: interpolate(
            frame,
            [0.2 * fps, 0.9 * fps],
            ["0px 40px", "0px 0px"],
            {
              ...clamp,
              easing: easeOut,
            },
          ),
        }}
      >
        Less jumble.
        <br />
        More sessions.
      </div>
      <div
        style={{
          fontSize: 48,
          fontWeight: 700,
          color: theme.primary,
          backgroundColor: "white",
          padding: "26px 60px",
          borderRadius: 999,
          opacity: interpolate(frame, [1 * fps, 1.5 * fps], [0, 1], clamp),
          scale: interpolate(frame, [1 * fps, 1.6 * fps], [0.85, 1], {
            ...clamp,
            easing: easeOut,
          }),
        }}
      >
        Join the waitlist
      </div>
      <div
        style={{
          fontSize: 44,
          fontWeight: 600,
          opacity: interpolate(frame, [1.6 * fps, 2.1 * fps], [0, 0.85], clamp),
        }}
      >
        djumble.com
      </div>
    </AbsoluteFill>
  );
};
