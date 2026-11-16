import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Card, FeatureLayout } from "./FeatureLayout";
import { blockColors, clamp, easeOut, theme } from "./theme";

const views = ["Week", "Month", "Horizontal", "Vertical"];
const boxW = 760;
const boxH = 400;

const WeekView: React.FC = () => (
  <div style={{ display: "flex", gap: 10, height: "100%" }}>
    {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d, i) => (
      <div
        key={d}
        style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}
      >
        <div style={{ fontSize: 22, color: theme.muted, fontWeight: 600 }}>
          {d}
        </div>
        {[0, 1, 2].map((j) => (
          <div
            key={j}
            style={{
              height: 70 + ((i + j) % 3) * 24,
              borderRadius: 10,
              backgroundColor: blockColors[(i + j) % blockColors.length],
            }}
          />
        ))}
      </div>
    ))}
  </div>
);

const MonthView: React.FC = () => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(7, 1fr)",
      gap: 8,
      height: "100%",
    }}
  >
    {new Array(35).fill(0).map((_, i) => (
      <div
        key={i}
        style={{
          borderRadius: 8,
          border: `2px solid ${theme.line}`,
          padding: 8,
          display: "flex",
          gap: 5,
          flexWrap: "wrap",
          alignContent: "flex-start",
        }}
      >
        {new Array((i * 7) % 4).fill(0).map((__, j) => (
          <div
            key={j}
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              backgroundColor: blockColors[(i + j) % blockColors.length],
            }}
          />
        ))}
      </div>
    ))}
  </div>
);

const HorizontalView: React.FC = () => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: 18,
      height: "100%",
    }}
  >
    {[0, 1, 2, 3, 4].map((r) => (
      <div key={r} style={{ display: "flex", gap: 10, flex: 1 }}>
        <div
          style={{ width: 90, borderRadius: 10, backgroundColor: theme.line }}
        />
        <div
          style={{
            marginLeft: (r * 47) % 120,
            width: 200 + ((r * 83) % 160),
            borderRadius: 10,
            backgroundColor: blockColors[r % blockColors.length],
          }}
        />
        <div
          style={{
            width: 140,
            borderRadius: 10,
            backgroundColor: blockColors[(r + 2) % blockColors.length],
          }}
        />
      </div>
    ))}
  </div>
);

const VerticalView: React.FC = () => (
  <div style={{ display: "flex", gap: 18, height: "100%" }}>
    {[0, 1, 2, 3, 4, 5].map((c) => (
      <div
        key={c}
        style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}
      >
        <div
          style={{ height: 40, borderRadius: 10, backgroundColor: theme.line }}
        />
        <div
          style={{
            marginTop: (c * 37) % 80,
            height: 120 + ((c * 53) % 90),
            borderRadius: 10,
            backgroundColor: blockColors[c % blockColors.length],
          }}
        />
        <div
          style={{
            height: 80,
            borderRadius: 10,
            backgroundColor: blockColors[(c + 3) % blockColors.length],
          }}
        />
      </div>
    ))}
  </div>
);

const viewComponents = [WeekView, MonthView, HorizontalView, VerticalView];

export const ViewsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = 0.8 * fps;
  const perView = 0.95 * fps;

  // Fractional index of the active view: hold each view, then slide to the next over 8 frames.
  const position = interpolate(
    frame,
    [
      start + perView,
      start + perView + 8,
      start + 2 * perView,
      start + 2 * perView + 8,
      start + 3 * perView,
      start + 3 * perView + 8,
    ],
    [0, 1, 1, 2, 2, 3],
    { ...clamp, easing: easeOut },
  );
  const tabWidth = boxW / views.length;

  return (
    <FeatureLayout
      step="Flexible views"
      title="See it your way"
      description="Switch between week and month, horizontal and vertical layouts in one click."
    >
      <Card style={{ width: boxW + 80 }}>
        <div
          style={{
            position: "relative",
            display: "flex",
            backgroundColor: theme.bg,
            borderRadius: 999,
            marginBottom: 30,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: tabWidth,
              left: position * tabWidth,
              borderRadius: 999,
              backgroundColor: theme.primary,
            }}
          />
          {views.map((v, i) => (
            <div
              key={v}
              style={{
                position: "relative",
                width: tabWidth,
                textAlign: "center",
                padding: "14px 0",
                fontSize: 26,
                fontWeight: 700,
                color: Math.abs(position - i) < 0.5 ? "white" : theme.muted,
              }}
            >
              {v}
            </div>
          ))}
        </div>
        <div style={{ position: "relative", width: boxW, height: boxH }}>
          {viewComponents.map((View, i) => (
            <div
              key={views[i]}
              style={{
                position: "absolute",
                inset: 0,
                opacity: interpolate(
                  Math.abs(position - i),
                  [0, 1],
                  [1, 0],
                  clamp,
                ),
              }}
            >
              <View />
            </div>
          ))}
        </div>
      </Card>
    </FeatureLayout>
  );
};
