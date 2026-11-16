import { interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { Card, FeatureLayout } from "./FeatureLayout";
import { blockColors, clamp, easeOut, theme } from "./theme";

const practitioners = [
  "Ava · RBT",
  "Marcus · RBT",
  "Priya · RBT",
  "Jordan · BCBA",
];
const hours = ["8a", "10a", "12p", "2p", "4p"];

// [row, start column, span in columns, client]
const sessions: [number, number, number, string][] = [
  [0, 0, 2, "Client A"],
  [0, 2.5, 2, "Client B"],
  [1, 0, 3, "Client C"],
  [1, 3.25, 1.5, "Client D"],
  [2, 0.5, 2, "Client E"],
  [2, 2.75, 2, "Client F"],
  [3, 0, 1.5, "Supervision"],
  [3, 1.75, 2, "Parent training"],
];

export const AutoScheduleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const colWidth = 130;
  const rowHeight = 96;
  const labelWidth = 210;

  return (
    <FeatureLayout
      step="Automatic scheduling"
      title="Schedules that build themselves"
      description="Djumble generates the week's schedule, matching practitioners to clients automatically."
    >
      <Card style={{ padding: 36 }}>
        <div
          style={{ display: "flex", marginLeft: labelWidth, marginBottom: 14 }}
        >
          {hours.map((h) => (
            <div
              key={h}
              style={{
                width: colWidth,
                fontSize: 24,
                color: theme.muted,
                fontWeight: 600,
              }}
            >
              {h}
            </div>
          ))}
        </div>
        <div style={{ position: "relative" }}>
          {practitioners.map((p) => (
            <div
              key={p}
              style={{
                display: "flex",
                alignItems: "center",
                height: rowHeight,
                borderTop: `2px solid ${theme.line}`,
              }}
            >
              <div style={{ width: labelWidth, fontSize: 26, fontWeight: 600 }}>
                {p}
              </div>
              <div style={{ width: colWidth * hours.length }} />
            </div>
          ))}
          {sessions.map(([row, start, span, client], i) => {
            const progress = interpolate(
              frame,
              [0.8 * fps + i * 4, 1.8 * fps + i * 4],
              [0, 1],
              { ...clamp, easing: easeOut },
            );
            const dx = (random(`sx${i}`) - 0.5) * 600 * (1 - progress);
            const dy = (random(`sy${i}`) - 0.5) * 400 * (1 - progress);
            const rot = (random(`sr${i}`) - 0.5) * 60 * (1 - progress);

            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: labelWidth + start * colWidth,
                  top: row * rowHeight + 14,
                  width: span * colWidth - 10,
                  height: rowHeight - 28,
                  borderRadius: 14,
                  backgroundColor: blockColors[i % blockColors.length],
                  color: "white",
                  fontSize: 24,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  paddingLeft: 18,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  translate: `${dx}px ${dy}px`,
                  rotate: `${rot}deg`,
                  opacity: interpolate(progress, [0, 0.2], [0, 1], clamp),
                }}
              >
                {client}
              </div>
            );
          })}
        </div>
      </Card>
    </FeatureLayout>
  );
};
