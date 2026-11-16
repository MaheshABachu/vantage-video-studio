import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Card, FeatureLayout } from "./FeatureLayout";
import { clamp, easeOut, theme } from "./theme";

const candidates = [
  { name: "Priya · RBT", note: "Available · knows client" },
  { name: "Marcus · RBT", note: "Available · 10 min away" },
  { name: "Lena · RBT", note: "Partially available" },
];

export const CallOutScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Timeline: session flagged as called out -> candidates appear -> best match fills the slot.
  const calledOut = interpolate(frame, [0.9 * fps, 1.2 * fps], [0, 1], clamp);
  const filled = interpolate(frame, [3.3 * fps, 3.7 * fps], [0, 1], clamp);

  const sessionColor =
    filled > 0.5 ? theme.teal : calledOut > 0.5 ? theme.red : theme.primary;
  const sessionLabel =
    filled > 0.5
      ? "Client C · Priya (replacement)"
      : calledOut > 0.5
        ? "Client C · Ava called out"
        : "Client C · Ava";

  return (
    <FeatureLayout
      step="Call-out replacement"
      title="Call-outs, covered in seconds"
      description="When someone calls out, Djumble finds the best available replacement so the session isn't lost."
    >
      <Card style={{ width: 860 }}>
        <div
          style={{
            fontSize: 26,
            color: theme.muted,
            fontWeight: 600,
            marginBottom: 16,
          }}
        >
          Tuesday · 9:00 – 12:00
        </div>
        <div
          style={{
            backgroundColor: sessionColor,
            color: "white",
            borderRadius: 16,
            padding: "26px 28px",
            fontSize: 34,
            fontWeight: 700,
            scale: interpolate(
              frame,
              [
                0.9 * fps,
                1.05 * fps,
                1.2 * fps,
                3.3 * fps,
                3.45 * fps,
                3.6 * fps,
              ],
              [1, 1.04, 1, 1, 1.04, 1],
              clamp,
            ),
          }}
        >
          {sessionLabel}
        </div>
        <div
          style={{
            marginTop: 34,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {candidates.map((c, i) => {
            const best = i === 0;
            return (
              <div
                key={c.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "20px 26px",
                  borderRadius: 16,
                  border: `2px solid ${best ? theme.teal : theme.line}`,
                  backgroundColor: best
                    ? `rgba(20, 163, 139, ${interpolate(frame, [2.4 * fps, 2.8 * fps], [0, 0.12], clamp)})`
                    : theme.surface,
                  opacity: interpolate(
                    frame,
                    [1.5 * fps + i * 6, 2 * fps + i * 6],
                    [0, 1],
                    clamp,
                  ),
                  translate: interpolate(
                    frame,
                    [1.5 * fps + i * 6, 2.1 * fps + i * 6],
                    ["40px 0px", "0px 0px"],
                    { ...clamp, easing: easeOut },
                  ),
                }}
              >
                <div>
                  <div style={{ fontSize: 30, fontWeight: 700 }}>{c.name}</div>
                  <div
                    style={{ fontSize: 24, color: theme.muted, marginTop: 4 }}
                  >
                    {c.note}
                  </div>
                </div>
                {best ? (
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      color: "white",
                      backgroundColor: theme.teal,
                      padding: "8px 18px",
                      borderRadius: 999,
                      opacity: interpolate(
                        frame,
                        [2.4 * fps, 2.8 * fps],
                        [0, 1],
                        clamp,
                      ),
                    }}
                  >
                    Best match
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </Card>
    </FeatureLayout>
  );
};
