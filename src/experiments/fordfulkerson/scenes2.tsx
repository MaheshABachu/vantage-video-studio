import type React from "react";
import { interpolate } from "remotion";
import {
  ITER1,
  flowEdges,
  NetworkGraph,
  residualEdges,
  type NodeId,
} from "./Graph";
import {
  Bullet,
  Caption,
  FormulaBox,
  M,
  prog,
  Reveal,
  SplitScene,
  useSec,
} from "./Layout";
import { clamp, ff } from "./theme";

const graphStyle = { width: 880 };

// Bar for value(f) under horizontal "ceilings" for each cut capacity.
export const DualityChart: React.FC<{
  value: number;
  cuts: number;
  meet: number;
}> = ({ value, cuts, meet }) => {
  const unit = 62;
  const y0 = 560;
  const lines = [
    { cap: 5, name: "{s}, {s,a,b}" },
    { cap: 6, name: "{s,b}" },
    { cap: 7, name: "{s,a}" },
  ];
  return (
    <svg viewBox="0 0 860 640" style={{ width: 820, overflow: "visible" }}>
      <line x1={110} y1={y0} x2={800} y2={y0} stroke={ff.line} strokeWidth={4} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((v) => (
        <text
          key={v}
          x={80}
          y={y0 - v * unit + 10}
          textAnchor="end"
          fontSize={28}
          fill={ff.muted}
          fontFamily={ff.font}
        >
          {v}
        </text>
      ))}
      {lines.map((l, i) => (
        <g key={l.cap} opacity={interpolate(cuts, [i, i + 1], [0, 1], clamp)}>
          <line
            x1={110}
            y1={y0 - l.cap * unit}
            x2={560}
            y2={y0 - l.cap * unit}
            stroke={ff.cap}
            strokeWidth={l.cap === 5 ? 6 : 3}
            strokeDasharray={l.cap === 5 ? undefined : "14 10"}
          />
          <text
            x={580}
            y={y0 - l.cap * unit + 10}
            fontSize={28}
            fontWeight={700}
            fill={ff.cap}
            fontFamily={ff.font}
          >
            cut {l.name}: {l.cap}
          </text>
        </g>
      ))}
      <rect
        x={220}
        y={y0 - value * unit}
        width={200}
        height={value * unit}
        rx={10}
        fill={ff.flow}
        opacity={0.85}
      />
      <text
        x={320}
        y={y0 + 56}
        textAnchor="middle"
        fontSize={34}
        fontWeight={800}
        fill={meet > 0.5 ? ff.sSide : ff.flow}
        fontFamily={ff.font}
      >
        value(f) = {value.toFixed(0)}
      </text>
      <circle
        cx={320}
        cy={y0 - 5 * unit}
        r={22 + meet * 12}
        fill="none"
        stroke={ff.sSide}
        strokeWidth={6}
        opacity={meet}
      />
    </svg>
  );
};

export const DualityScene: React.FC = () => {
  const t = useSec();
  const value = interpolate(t, [5, 6.5, 7.5, 9, 10, 12], [0, 2, 2, 4, 4, 5], {
    ...clamp,
  });
  return (
    <SplitScene
      kicker="Two optimization problems"
      title="Every flow fits under every cut"
      visual={
        <DualityChart
          value={value}
          cuts={interpolate(t, [2, 4.5], [0, 3], clamp)}
          meet={prog(t, 12, 13)}
        />
      }
    >
      <Bullet at={0.8}>
        <b>Max flow:</b> find a flow of maximum value
      </Bullet>
      <Bullet at={2} color={ff.cap}>
        <b>Min cut:</b> find a cut of minimum capacity
      </Bullet>
      <Bullet at={5} color={ff.muted}>
        <M>f(S,T) − f(T,S) ≤ f(S,T) ≤ c(S,T)</M>
      </Bullet>
      <FormulaBox at={8.5}>
        <b style={{ fontFamily: ff.font, fontStyle: "normal" }}>Lemma 3</b>
        <br />
        max flow value ≤ min cut capacity
      </FormulaBox>
      <Reveal at={12.5} style={{ marginTop: 24, color: ff.sSide, fontWeight: 700 }}>
        Here they meet at 5. Coincidence? No — Ford–Fulkerson proves they
        always do.
      </Reveal>
    </SplitScene>
  );
};

export const ResidualScene: React.FC = () => {
  const t = useSec();
  const toResidual = prog(t, 6.5, 7.5);
  return (
    <SplitScene
      kicker="Residual network"
      title={"What can still change?"}
      visual={
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <div style={{ position: "relative", ...graphStyle }}>
            <NetworkGraph
              style={{ ...graphStyle, opacity: 1 - toResidual }}
              edges={flowEdges(ITER1)}
            />
            <NetworkGraph
              style={{
                ...graphStyle,
                position: "absolute",
                left: 0,
                top: 0,
                opacity: toResidual,
              }}
              edges={residualEdges(ITER1)}
            />
          </div>
          <Caption color={toResidual > 0.5 ? ff.residual : ff.flow}>
            {toResidual > 0.5 ? (
              <>
                residual network <M>G</M>
                <sub>
                  <M>f</M>
                </sub>
              </>
            ) : (
              <>
                flow <M>f</M> with value 3 (path <M>s → a → b → t</M>)
              </>
            )}
          </Caption>
        </div>
      }
    >
      <Bullet at={1} color={ff.residual}>
        <M>
          G<sub>f</sub>
        </M>{" "}
        has the same vertices and edges — only capacities change
      </Bullet>
      <FormulaBox at={3} color={ff.residual}>
        c<sub>f</sub>(u, v) = c(u, v) − f(u, v) + f(v, u)
      </FormulaBox>
      <Bullet at={7.5}>
        <span style={{ color: ff.residual }}>Forward:</span> unused capacity.{" "}
        <span style={{ color: ff.residual }}>Backward:</span> flow we could
        undo
      </Bullet>
      <Bullet at={11} color={ff.muted}>
        Always <M>
          c<sub>f</sub> ≥ 0
        </M>, and{" "}
        <M>
          c<sub>f</sub>(u,v) + c<sub>f</sub>(v,u) = c(u,v) + c(v,u)
        </M>
      </Bullet>
    </SplitScene>
  );
};

const PATH: [NodeId, NodeId][] = [
  ["s", "b"],
  ["b", "a"],
  ["a", "t"],
];

export const AugmentScene: React.FC = () => {
  const t = useSec();
  const reachAt: Record<NodeId, number> = { s: 2, b: 3, a: 4, t: 5 };
  const onPath = (u: NodeId, w: NodeId) =>
    PATH.some(([x, y]) => x === u && y === w);
  const pathOn = prog(t, 7.5, 8.3);

  return (
    <SplitScene
      kicker="Augmenting paths"
      title="Find room to push more"
      visual={
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <NetworkGraph
            style={graphStyle}
            nodes={Object.fromEntries(
              (["s", "a", "b", "t"] as NodeId[]).map((v) => [
                v,
                {
                  color: t >= reachAt[v] ? ff.sSide : ff.muted,
                  glow: prog(t, reachAt[v], reachAt[v] + 0.5),
                },
              ]),
            )}
            edges={residualEdges(
              ITER1,
              (u, w) =>
                onPath(u, w) && pathOn > 0
                  ? { color: ff.cap, labelColor: ff.cap, width: 9, flowing: true }
                  : {},
              true,
            )}
          />
          <Caption color={ff.cap} opacity={pathOn}>
            δ = min(2, 3, 2) = 2
          </Caption>
        </div>
      }
    >
      <Bullet at={1} color={ff.sSide}>
        <b>reachable(G)</b>: vertices reachable from <M>s</M> on positive-capacity
        edges — BFS/DFS in <M>O(|V| + |E|)</M>
      </Bullet>
      <Bullet at={5.5} color={ff.cap}>
        <b>Augmenting path:</b> simple <M>s → t</M> path of positive-capacity
        edges. Exists ⇔ <M>t</M> is reachable
      </Bullet>
      <Bullet at={8.5}>
        Let <M>δ</M> = smallest capacity on the path. Sending <M>δ</M> along it
        is a flow of value <M>δ &gt; 0</M>
      </Bullet>
      <Reveal at={11} style={{ marginTop: 26, color: ff.muted }}>
        Note: this path uses <M>b → a</M> — it undoes flow on <M>a → b</M>.
      </Reveal>
    </SplitScene>
  );
};

const PairDiagram: React.FC<{
  u: string;
  v: string;
  fwd: number;
  bwd: number;
}> = ({ u, v, fwd, bwd }) => (
  <svg viewBox="0 0 800 400" style={{ width: 800, overflow: "visible" }}>
    <defs>
      <marker
        id="ah"
        viewBox="0 0 10 10"
        refX={8}
        refY={5}
        markerWidth={4}
        markerHeight={4}
        orient="auto"
      >
        <path d="M0,0 L10,5 L0,10 z" fill={ff.flow} />
      </marker>
    </defs>
    <path
      d="M 200 170 Q 400 60 600 170"
      fill="none"
      stroke={ff.flow}
      strokeWidth={8}
      markerEnd="url(#ah)"
      opacity={fwd > 0.05 ? 1 : 0.25}
    />
    <path
      d="M 600 230 Q 400 340 200 230"
      fill="none"
      stroke={ff.flow}
      strokeWidth={8}
      markerEnd="url(#ah)"
      opacity={bwd > 0.05 ? 1 : 0.25}
    />
    <text x={400} y={90} textAnchor="middle" fontSize={56} fontWeight={800} fill={ff.flow} fontFamily={ff.font}>
      {Math.round(fwd)}
    </text>
    <text x={400} y={350} textAnchor="middle" fontSize={56} fontWeight={800} fill={ff.flow} fontFamily={ff.font}>
      {Math.round(bwd)}
    </text>
    {[
      [140, u],
      [660, v],
    ].map(([x, label]) => (
      <g key={String(label)}>
        <circle cx={Number(x)} cy={200} r={60} fill={ff.panel} stroke={ff.ink} strokeWidth={5} />
        <text x={Number(x)} y={218} textAnchor="middle" fontSize={56} fontStyle="italic" fontFamily={ff.math} fill={ff.ink}>
          {label}
        </text>
      </g>
    ))}
  </svg>
);

export const CancelScene: React.FC = () => {
  const t = useSec();
  const second = t >= 8;
  const k1 = prog(t, 3, 4.5);
  const k2 = prog(t, 10.5, 12);
  return (
    <SplitScene
      kicker="Combining flows"
      title="Add, then cancel"
      visual={
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {second ? (
            <PairDiagram u="a" v="b" fwd={3 - 2 * k2} bwd={2 - 2 * k2} />
          ) : (
            <PairDiagram u="u" v="v" fwd={7 - 3 * k1} bwd={3 - 3 * k1} />
          )}
          <Caption color={ff.flow}>
            {second
              ? k2 > 0.5
                ? "f ⊕ f′ on a→b: 3 − 2 = 1"
                : "f puts 3 on a→b, f′ puts 2 on b→a"
              : k1 > 0.5
                ? "7 − 3 = 4  and  3 − 3 = 0"
                : "7 units u→v, 3 units v→u"}
          </Caption>
        </div>
      }
    >
      <FormulaBox at={1} fontSize={36}>
        cancel(g)(u,v) = g(u,v) − min(g(u,v), g(v,u))
      </FormulaBox>
      <Bullet at={3}>
        Removes 2-cycles of flow. Same value, same residual network — a{" "}
        <i>canonical</i> flow
      </Bullet>
      <Bullet at={6} color={ff.cap}>
        <M>f ⊕ g</M> = cancel(<M>f + g</M>), with <M>+</M> edge by edge
      </Bullet>
      <Bullet at={9} color={ff.residual}>
        <b>Lemma 5:</b> if <M>f′</M> is a flow in{" "}
        <M>
          G<sub>f</sub>
        </M>
        , then <M>f ⊕ f′</M> is a flow in <M>G</M> with value{" "}
        <M>value(f) + value(f′)</M>
      </Bullet>
    </SplitScene>
  );
};
