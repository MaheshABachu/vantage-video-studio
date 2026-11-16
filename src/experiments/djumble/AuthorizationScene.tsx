import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Card, FeatureLayout } from "./FeatureLayout";
import { clamp, easeOut, theme } from "./theme";

const codes = [
  { code: "97153", label: "Direct therapy", used: 212, limit: 260 },
  { code: "97155", label: "Protocol modification", used: 31, limit: 40 },
  { code: "97156", label: "Family guidance", used: 6, limit: 16 },
];

export const AuthorizationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <FeatureLayout
      step="Client authorizations"
      title="Stay inside every authorization"
      description="Service codes, hour limits and date ranges are tracked per client, so schedules stay billable."
    >
      <Card style={{ width: 860 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 30,
          }}
        >
          <div style={{ fontSize: 34, fontWeight: 700 }}>Client C</div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 600,
              color: theme.primary,
              backgroundColor: theme.primarySoft,
              padding: "8px 18px",
              borderRadius: 999,
            }}
          >
            Jan 1 – Jun 30
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {codes.map((c, i) => {
            const progress = interpolate(
              frame,
              [0.8 * fps + i * 6, 2.4 * fps + i * 6],
              [0, c.used / c.limit],
              { ...clamp, easing: easeOut },
            );
            return (
              <div
                key={c.code}
                style={{
                  padding: "20px 24px",
                  borderRadius: 16,
                  border: `2px solid ${theme.line}`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 26,
                    marginBottom: 14,
                  }}
                >
                  <span>
                    <span style={{ fontWeight: 800 }}>{c.code}</span>
                    <span style={{ color: theme.muted }}> · {c.label}</span>
                  </span>
                  <span style={{ fontWeight: 600 }}>
                    {Math.round(progress * c.limit)} / {c.limit} hrs
                  </span>
                </div>
                <div
                  style={{
                    height: 16,
                    borderRadius: 999,
                    backgroundColor: theme.line,
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${progress * 100}%`,
                      borderRadius: 999,
                      backgroundColor: theme.primary,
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
