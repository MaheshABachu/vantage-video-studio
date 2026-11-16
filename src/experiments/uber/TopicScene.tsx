import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Backdrop, fadeIn, PopText } from "./components";
import { clamp, easeOut, theme } from "./theme";

// Axis order + relative weights read off the site's Topic Chart (clockwise from top).
const axes: { label: string; v: number }[] = [
  { label: "Array", v: 1 },
  { label: "BFS", v: 0.47 },
  { label: "Union-Find", v: 0.42 },
  { label: "DFS", v: 0.36 },
  { label: "Matrix", v: 0.3 },
  { label: "Hash Table", v: 0.24 },
  { label: "DP", v: 0.2 },
  { label: "Sorting", v: 0.2 },
  { label: "Heap", v: 0.2 },
  { label: "Graph", v: 0.12 },
  { label: "Design", v: 0.1 },
  { label: "Queue", v: 0.1 },
  { label: "Tree", v: 0.12 },
  { label: "Binary Search", v: 0.1 },
  { label: "Greedy", v: 0.06 },
  { label: "Data Stream", v: 0.04 },
];

const SIZE = 940;
const C = SIZE / 2;
const R = 270;
const N = axes.length;
const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
const pt = (i: number, r: number) => [C + r * Math.cos(angle(i)), C + r * Math.sin(angle(i))];
const HOT = new Set(["Array", "BFS", "Union-Find", "DFS"]);

export const TopicScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const web = interpolate(frame, [0, 20], [0, 1], { ...clamp, easing: easeOut });
  const hl = interpolate(frame, [62, 74], [0, 1], clamp);

  const poly = axes
    .map((a, i) => {
      const s = spring({ frame: frame - 14 - i * 1.4, fps, config: { damping: 12, stiffness: 120 } });
      const [x, y] = pt(i, R * Math.max(0.03, a.v) * s);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <AbsoluteFill>
      <Backdrop glow={0.8} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
          fontFamily: theme.font,
          padding: "0 60px",
        }}
      >
        <PopText text="What Uber actually tests" size={84} highlight={["actually"]} />

        <div
          style={{
            width: SIZE,
            borderRadius: 32,
            backgroundColor: theme.surface,
            border: `2px solid ${theme.line}`,
            paddingTop: 30,
            opacity: web,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              fontSize: 36,
              fontWeight: 700,
              color: theme.ink,
              paddingLeft: 36,
            }}
          >
            <div style={{ width: 16, height: 16, borderRadius: 8, background: theme.accent }} />
            Topic Chart
          </div>
          <svg width={SIZE} height={SIZE - 60} viewBox={`0 30 ${SIZE} ${SIZE - 60}`}>
            {[0.2, 0.4, 0.6, 0.8, 1].map((k) => (
              <polygon
                key={k}
                points={axes.map((_, i) => pt(i, R * k * web).join(",")).join(" ")}
                fill="none"
                stroke={theme.line}
                strokeWidth={2}
              />
            ))}
            {axes.map((_, i) => {
              const [x, y] = pt(i, R * web);
              return <line key={i} x1={C} y1={C} x2={x} y2={y} stroke={theme.line} strokeWidth={2} />;
            })}
            <polygon
              points={poly}
              fill="rgba(124,140,248,0.28)"
              stroke={theme.accent}
              strokeWidth={5}
              strokeLinejoin="round"
              style={{ filter: `drop-shadow(0 0 ${12 + hl * 14}px ${theme.accent}aa)` }}
            />
            {axes.map((a, i) => {
              const [x, y] = pt(i, R + 44);
              const cos = Math.cos(angle(i));
              const anchor = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
              const hot = HOT.has(a.label);
              return (
                <text
                  key={a.label}
                  x={x}
                  y={y + 10}
                  textAnchor={anchor}
                  fontFamily={theme.font}
                  fontSize={hot ? 29 + hl * 5 : 27}
                  fontWeight={hot && hl > 0 ? 800 : 500}
                  fill={hot && hl > 0 ? theme.accent : theme.muted}
                  opacity={fadeIn(frame, 8 + i, 10) * (hot ? 1 : 1 - hl * 0.5)}
                >
                  {a.label}
                </text>
              );
            })}
          </svg>
        </div>

        <div
          style={{
            fontSize: 50,
            fontWeight: 700,
            color: theme.ink,
            textAlign: "center",
            lineHeight: 1.25,
            opacity: fadeIn(frame, 70),
            transform: `translateY(${(1 - fadeIn(frame, 70)) * 30}px)`,
          }}
        >
          <span style={{ color: theme.accent }}>Arrays</span> everywhere.
          <br />
          Then <span style={{ color: theme.accent }}>grids &amp; graphs</span>.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
