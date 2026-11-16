import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Card, FeatureLayout } from "./FeatureLayout";
import { clamp, easeOut, theme } from "./theme";

// Illustrative sample values for the dashboard mockup.
const weekly = [0.55, 0.72, 0.48, 0.86, 0.64];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export const AnalyticsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = interpolate(frame, [0.8 * fps, 2.4 * fps], [0, 1], {
    ...clamp,
    easing: easeOut,
  });

  return (
    <FeatureLayout
      step="Time analytics"
      title="Know what scheduling costs you"
      description="A dashboard of time spent scheduling and the revenue at risk from unfilled sessions."
    >
      <Card style={{ width: 860 }}>
        <div style={{ display: "flex", gap: 22, marginBottom: 34 }}>
          <div
            style={{
              flex: 1,
              borderRadius: 18,
              padding: "24px 26px",
              backgroundColor: theme.primarySoft,
            }}
          >
            <div style={{ fontSize: 24, color: theme.muted, fontWeight: 600 }}>
              Hours spent scheduling
            </div>
            <div
              style={{ fontSize: 64, fontWeight: 800, color: theme.primary }}
            >
              {(count * 6.5).toFixed(1)} hrs
            </div>
          </div>
          <div
            style={{
              flex: 1,
              borderRadius: 18,
              padding: "24px 26px",
              backgroundColor: theme.redSoft,
            }}
          >
            <div style={{ fontSize: 24, color: theme.muted, fontWeight: 600 }}>
              Revenue at risk
            </div>
            <div style={{ fontSize: 64, fontWeight: 800, color: theme.red }}>
              ${Math.round(count * 4820).toLocaleString("en-US")}
            </div>
          </div>
        </div>
        <div
          style={{
            fontSize: 24,
            color: theme.muted,
            fontWeight: 600,
            marginBottom: 16,
          }}
        >
          Unfilled session hours this week
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 26,
            height: 220,
          }}
        >
          {weekly.map((v, i) => (
            <div
              key={days[i]}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-end",
                height: "100%",
                gap: 10,
              }}
            >
              <div
                style={{
                  width: "100%",
                  borderRadius: "12px 12px 4px 4px",
                  backgroundColor: theme.primary,
                  height: `${
                    interpolate(
                      frame,
                      [1 * fps + i * 4, 2.2 * fps + i * 4],
                      [0, v],
                      { ...clamp, easing: easeOut },
                    ) * 100
                  }%`,
                }}
              />
              <div
                style={{ fontSize: 22, color: theme.muted, fontWeight: 600 }}
              >
                {days[i]}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            fontSize: 18,
            color: theme.muted,
            marginTop: 18,
            textAlign: "right",
          }}
        >
          Sample data
        </div>
      </Card>
    </FeatureLayout>
  );
};
