import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Card, FeatureLayout } from "./FeatureLayout";
import { clamp, easeOut, theme } from "./theme";

const rows = [
  { name: "Ava · RBT", done: 0.92 },
  { name: "Marcus · RBT", done: 0.64 },
  { name: "Priya · RBT", done: 0.38 },
  { name: "Lena · RBT", done: 0.81 },
];

export const SupervisionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <FeatureLayout
      step="Supervision tracking"
      title="Never miss required hours"
      description="Track every practitioner's supervision hours against what's required, at a glance."
    >
      <Card style={{ width: 860 }}>
        <div style={{ fontSize: 30, fontWeight: 700, marginBottom: 30 }}>
          Supervision this month
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          {rows.map((r, i) => {
            const progress = interpolate(
              frame,
              [0.8 * fps + i * 5, 2.4 * fps + i * 5],
              [0, r.done],
              { ...clamp, easing: easeOut },
            );
            const low = r.done < 0.5;
            const color = low ? theme.amber : theme.teal;
            return (
              <div key={r.name}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 28,
                    marginBottom: 12,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{r.name}</span>
                  <span
                    style={{
                      color: low ? theme.amber : theme.muted,
                      fontWeight: 600,
                    }}
                  >
                    {Math.round(progress * 100)}% of required
                  </span>
                </div>
                <div
                  style={{
                    height: 22,
                    borderRadius: 999,
                    backgroundColor: theme.line,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${progress * 100}%`,
                      borderRadius: 999,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </FeatureLayout>
  );
};
