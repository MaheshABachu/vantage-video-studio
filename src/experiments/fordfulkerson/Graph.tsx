import type React from "react";
import { useCurrentFrame } from "remotion";
import { ff } from "./theme";

export type NodeId = "s" | "a" | "b" | "t";

// Running example used throughout the video. Max flow = 5.
export const POS: Record<NodeId, { x: number; y: number }> = {
  s: { x: 110, y: 320 },
  a: { x: 500, y: 100 },
  b: { x: 500, y: 540 },
  t: { x: 890, y: 320 },
};

export const CAP: { from: NodeId; to: NodeId; c: number }[] = [
  { from: "s", to: "a", c: 3 },
  { from: "s", to: "b", c: 2 },
  { from: "a", to: "b", c: 3 },
  { from: "a", to: "t", c: 2 },
  { from: "b", to: "t", c: 3 },
];

export type EdgeSpec = {
  from: NodeId;
  to: NodeId;
  label?: string;
  color?: string;
  width?: number;
  opacity?: number;
  // Perpendicular bow of the edge, used to draw u->v and v->u side by side.
  bend?: number;
  // 0..1, how much of the edge has been drawn.
  draw?: number;
  flowing?: boolean;
  dashed?: boolean;
  labelSide?: 1 | -1;
  labelColor?: string;
};

export type NodeStyle = {
  color?: string;
  glow?: number;
  opacity?: number;
};

const R = 44;

type Pt = { x: number; y: number };

const bez = (p0: Pt, c: Pt, p1: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * c.x + t * t * p1.x,
  y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * c.y + t * t * p1.y,
});

const unit = (dx: number, dy: number) => {
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
};

const Edge: React.FC<{ e: EdgeSpec; frame: number }> = ({ e, frame }) => {
  const p1 = POS[e.from];
  const p2 = POS[e.to];
  const bend = e.bend ?? 0;
  const d = unit(p2.x - p1.x, p2.y - p1.y);
  const n = { x: -d.y, y: d.x };
  const ctrl = {
    x: (p1.x + p2.x) / 2 + n.x * bend * 2,
    y: (p1.y + p2.y) / 2 + n.y * bend * 2,
  };
  const ds = unit(ctrl.x - p1.x, ctrl.y - p1.y);
  const de = unit(ctrl.x - p2.x, ctrl.y - p2.y);
  const start = { x: p1.x + ds.x * (R + 4), y: p1.y + ds.y * (R + 4) };
  const tip = { x: p2.x + de.x * (R + 4), y: p2.y + de.y * (R + 4) };
  const arrowLen = 22;
  const end = { x: tip.x + de.x * arrowLen, y: tip.y + de.y * arrowLen };
  const color = e.color ?? ff.line;
  const width = e.width ?? 5;
  const draw = e.draw ?? 1;
  const opacity = e.opacity ?? 1;
  const path = `M ${start.x} ${start.y} Q ${ctrl.x} ${ctrl.y} ${end.x} ${end.y}`;

  const side = bend !== 0 ? Math.sign(bend) : (e.labelSide ?? 1);
  const mid = bez(start, ctrl, end, 0.5);
  const lp = { x: mid.x + n.x * side * 34, y: mid.y + n.y * side * 34 };

  const back = { x: -de.x, y: -de.y };
  const perp = { x: -back.y, y: back.x };
  const arrow = [
    tip,
    {
      x: tip.x - back.x * arrowLen + perp.x * 12,
      y: tip.y - back.y * arrowLen + perp.y * 12,
    },
    {
      x: tip.x - back.x * arrowLen - perp.x * 12,
      y: tip.y - back.y * arrowLen - perp.y * 12,
    },
  ]
    .map((p) => `${p.x},${p.y}`)
    .join(" ");

  const dots = e.flowing && draw >= 1 ? [0, 1, 2, 3] : [];

  return (
    <g opacity={opacity}>
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={e.dashed ? "0.03 0.03" : "1 1"}
        strokeDashoffset={e.dashed ? 0 : 1 - draw}
      />
      <polygon points={arrow} fill={color} opacity={draw >= 0.98 ? 1 : 0} />
      {dots.map((i) => {
        const t = (((frame / 45 + i / dots.length) % 1) + 1) % 1;
        const p = bez(start, ctrl, end, 0.08 + t * 0.8);
        return (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={width * 0.9 + 3}
            fill="#FFFFFF"
            opacity={0.85 * Math.sin(Math.PI * t)}
          />
        );
      })}
      {e.label ? (
        <g opacity={draw >= 0.98 ? 1 : 0}>
          <rect
            x={lp.x - (e.label.length * 13 + 22) / 2}
            y={lp.y - 25}
            width={e.label.length * 13 + 22}
            height={50}
            rx={14}
            fill={ff.bg}
            stroke={e.labelColor ?? color}
            strokeWidth={2}
          />
          <text
            x={lp.x}
            y={lp.y + 11}
            textAnchor="middle"
            fontSize={30}
            fontWeight={700}
            fontFamily={ff.font}
            fill={e.labelColor ?? (color === ff.line ? ff.ink : color)}
          >
            {e.label}
          </text>
        </g>
      ) : null}
    </g>
  );
};

export const NetworkGraph: React.FC<{
  edges: EdgeSpec[];
  nodes?: Partial<Record<NodeId, NodeStyle>>;
  style?: React.CSSProperties;
}> = ({ edges, nodes = {}, style }) => {
  const frame = useCurrentFrame();
  const ids: NodeId[] = ["s", "a", "b", "t"];

  return (
    <svg viewBox="0 0 1000 640" style={{ overflow: "visible", ...style }}>
      {edges.map((e, i) => (
        <Edge key={`${e.from}${e.to}${i}`} e={e} frame={frame} />
      ))}
      {ids.map((id) => {
        const p = POS[id];
        const st = nodes[id] ?? {};
        const color = st.color ?? (id === "s" || id === "t" ? ff.ink : ff.muted);
        return (
          <g key={id} opacity={st.opacity ?? 1}>
            {st.glow ? (
              <circle
                cx={p.x}
                cy={p.y}
                r={R + 18}
                fill={color}
                opacity={0.25 * st.glow}
              />
            ) : null}
            <circle
              cx={p.x}
              cy={p.y}
              r={R}
              fill={ff.panel}
              stroke={color}
              strokeWidth={5}
            />
            <text
              x={p.x}
              y={p.y + 15}
              textAnchor="middle"
              fontSize={44}
              fontStyle="italic"
              fontFamily={ff.math}
              fill={ff.ink}
            >
              {id}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

type EdgeKey = "sa" | "sb" | "ab" | "at" | "bt";

export const ZERO: Record<EdgeKey, number> = { sa: 0, sb: 0, ab: 0, at: 0, bt: 0 };
export const ITER1: Record<EdgeKey, number> = { sa: 3, sb: 0, ab: 3, at: 0, bt: 3 };
export const FINAL: Record<EdgeKey, number> = { sa: 3, sb: 2, ab: 1, at: 2, bt: 3 };

const key = (from: NodeId, to: NodeId) => `${from}${to}` as EdgeKey;

// Edges labelled "f/c", flowing where f > 0.
export const flowEdges = (
  f: Record<EdgeKey, number>,
  extra: (from: NodeId, to: NodeId) => Partial<EdgeSpec> = () => ({}),
): EdgeSpec[] =>
  CAP.map(({ from, to, c }) => {
    const v = f[key(from, to)];
    return {
      from,
      to,
      label: `${v}/${c}`,
      color: v > 0 ? ff.flow : ff.line,
      labelColor: v > 0 ? ff.flow : ff.ink,
      width: v > 0 ? 7 : 5,
      flowing: v > 0,
      ...extra(from, to),
    };
  });

// Colors a cut (S, T): S->T edges in amber, T->S edges dashed red.
export const cutStyle = (S: NodeId[]) => {
  const inS = (v: NodeId) => S.includes(v);
  const nodes: Partial<Record<NodeId, NodeStyle>> = {};
  (["s", "a", "b", "t"] as NodeId[]).forEach((v) => {
    nodes[v] = { color: inS(v) ? ff.sSide : ff.tSide, glow: 1 };
  });
  const edge = (from: NodeId, to: NodeId): Partial<EdgeSpec> => {
    if (inS(from) && !inS(to)) {
      return { color: ff.cap, labelColor: ff.cap, width: 9 };
    }
    if (!inS(from) && inS(to)) {
      return { color: ff.tSide, labelColor: ff.tSide, dashed: true };
    }
    return { opacity: 0.35 };
  };
  return { nodes, edge };
};

export const CUTS: { S: NodeId[]; name: string; cap: number; capSum: string; flowSum: string }[] = [
  { S: ["s"], name: "{s}", cap: 5, capSum: "3 + 2 = 5", flowSum: "(3 + 2) − 0 = 5" },
  { S: ["s", "a"], name: "{s, a}", cap: 7, capSum: "2 + 3 + 2 = 7", flowSum: "(2 + 1 + 2) − 0 = 5" },
  { S: ["s", "b"], name: "{s, b}", cap: 6, capSum: "3 + 3 = 6", flowSum: "(3 + 3) − 1 = 5" },
  { S: ["s", "a", "b"], name: "{s, a, b}", cap: 5, capSum: "2 + 3 = 5", flowSum: "(2 + 3) − 0 = 5" },
];

// Residual network G_f: c_f(u,v) = c(u,v) - f(u,v) + f(v,u), drawn as edge pairs.
export const residualEdges = (
  f: Record<EdgeKey, number>,
  extra: (from: NodeId, to: NodeId, cf: number) => Partial<EdgeSpec> = () => ({}),
  hideZero = false,
): EdgeSpec[] =>
  CAP.flatMap(({ from, to, c }) => {
    const v = f[key(from, to)];
    const pair: [NodeId, NodeId, number][] = [
      [from, to, c - v],
      [to, from, v],
    ];
    return pair.map(([u, w, cf]) => ({
      from: u,
      to: w,
      bend: 22,
      label: String(cf),
      color: cf > 0 ? ff.residual : ff.line,
      labelColor: cf > 0 ? ff.residual : ff.muted,
      dashed: cf === 0,
      opacity: cf === 0 ? (hideZero ? 0 : 0.5) : 1,
      width: 5,
      ...extra(u, w, cf),
    }));
  });
