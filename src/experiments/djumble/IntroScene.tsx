import {
  AbsoluteFill,
  interpolate,
  random,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { blockColors, clamp, easeOut, theme } from "./theme";

// Nine blocks start scattered ("jumbled") and settle into a neat grid.
const LogoMark: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const size = 54;
  const gap = 12;

  return (
    <div
      style={{
        position: "relative",
        width: size * 3 + gap * 2,
        height: size * 3 + gap * 2,
      }}
    >
      {new Array(9).fill(0).map((_, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const progress = interpolate(
          frame,
          [0.2 * fps + i * 2, 1.4 * fps + i * 2],
          [0, 1],
          { ...clamp, easing: easeOut },
        );
        const startX = (random(`x${i}`) - 0.5) * 700;
        const startY = (random(`y${i}`) - 0.5) * 500;
        const startRot = (random(`r${i}`) - 0.5) * 180;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: col * (size + gap),
              top: row * (size + gap),
              width: size,
              height: size,
              borderRadius: 14,
              backgroundColor: blockColors[i % blockColors.length],
              translate: `${startX * (1 - progress)}px ${startY * (1 - progress)}px`,
              rotate: `${startRot * (1 - progress)}deg`,
              opacity: interpolate(progress, [0, 0.15], [0, 1], clamp),
            }}
          />
        );
      })}
    </div>
  );
};

export const IntroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bg,
        fontFamily: theme.font,
        color: theme.ink,
        alignItems: "center",
        justifyContent: "center",
        gap: 60,
      }}
    >
      <LogoMark />
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: 150,
            fontWeight: 800,
            letterSpacing: -4,
            opacity: interpolate(frame, [1.3 * fps, 1.9 * fps], [0, 1], clamp),
            translate: interpolate(
              frame,
              [1.3 * fps, 2 * fps],
              ["0px 30px", "0px 0px"],
              { ...clamp, easing: easeOut },
            ),
          }}
        >
          Djumble
        </div>
        <div
          style={{
            fontSize: 56,
            fontWeight: 500,
            color: theme.muted,
            marginTop: 10,
            opacity: interpolate(frame, [1.9 * fps, 2.5 * fps], [0, 1], clamp),
            translate: interpolate(
              frame,
              [1.9 * fps, 2.6 * fps],
              ["0px 30px", "0px 0px"],
              { ...clamp, easing: easeOut },
            ),
          }}
        >
          Dejumble your{" "}
          <span style={{ color: theme.primary, fontWeight: 700 }}>
            ABA schedule
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
