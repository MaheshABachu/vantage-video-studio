import type React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import {
  cutStyle,
  FINAL,
  flowEdges,
  ITER1,
  NetworkGraph,
  residualEdges,
  ZERO,
  type EdgeSpec,
  type NodeId,
  type NodeStyle,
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
import { DualityChart } from "./scenes2";
import { clamp, ff } from "./theme";

const CODE = [
  "f ← all-zeros flow",
  "while G_f has an augmenting path P:",
  "    f′ ← flow of value δ along P",
  "    f ← f ⊕ f′",
  "return f",
];

const highlightPath =
  (path: [NodeId, NodeId][]) =>
  (u: NodeId, w: NodeId): Partial<EdgeSpec> =>
    path.some(([x, y]) => x === u && y === w)
      ? { color: ff.cap, labelColor: ff.cap, width: 9, flowing: true }
      : {};

type Step = {
  until: number;
  line: number;
  value: number;
  edges: EdgeSpec[];
  nodes?: Partial<Record<NodeId, NodeStyle>>;
  caption: React.ReactNode;
  captionColor: string;
};

const P1: [NodeId, NodeId][] = [
  ["s", "a"],
  ["a", "b"],
  ["b", "t"],
];
const P2: [NodeId, NodeId][] = [
  ["s", "b"],
  ["b", "a"],
  ["a", "t"],
];

const STEPS: Step[] = [
  {
    until: 3.5,
    line: 0,
    value: 0,
    edges: flowEdges(ZERO),
    caption: "start: flow f = 0 everywhere",
    captionColor: ff.muted,
  },
  {
    until: 7,
    line: 2,
    value: 0,
    edges: residualEdges(ZERO, highlightPath(P1), true),
    caption: (
      <>
      in <M>
        G<sub>f</sub>
      </M>
      : path s → a → b → t, δ = 3
    </>
    ),
    captionColor: ff.cap,
  },
  {
    until: 9.5,
    line: 3,
    value: 3,
    edges: flowEdges(ITER1),
    caption: "f ← f ⊕ f′   (value 3)",
    captionColor: ff.flow,
  },
  {
    until: 13.5,
    line: 2,
    value: 3,
    edges: residualEdges(ITER1, highlightPath(P2), true),
    caption: (
      <>
      in <M>
        G<sub>f</sub>
      </M>
      : path s → b → a → t, δ = 2
    </>
    ),
    captionColor: ff.cap,
  },
  {
    until: 17,
    line: 3,
    value: 5,
    edges: flowEdges(FINAL),
    caption: "a → b: 3 − 2 = 1 after cancelling   (value 5)",
    captionColor: ff.flow,
  },
  {
    until: 20.5,
    line: 1,
    value: 5,
    edges: residualEdges(FINAL, () => ({}), true),
    nodes: { s: { color: ff.sSide, glow: 1 } },
    caption: (
      <>
      in <M>
        G<sub>f</sub>
      </M>
      : only s reachable — no augmenting path
    </>
    ),
    captionColor: ff.tSide,
  },
  {
    until: 99,
    line: 4,
    value: 5,
    edges: flowEdges(FINAL, cutStyle(["s"]).edge),
    nodes: cutStyle(["s"]).nodes,
    caption: "value 5 = capacity of cut ({s}, V ∖ {s}) ⇒ maximum",
    captionColor: ff.sSide,
  },
];

export const AlgorithmScene: React.FC = () => {
  const t = useSec();
  const step = STEPS.find((s) => t < s.until) ?? STEPS[STEPS.length - 1];
  const show = prog(t, 0.6, 1.4);

  return (
    <SplitScene
      kicker="The algorithm"
      title="Ford–Fulkerson"
      visual={
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 26,
            opacity: show,
          }}
        >
          <NetworkGraph style={{ width: 860 }} edges={step.edges} nodes={step.nodes} />
          <Caption color={step.captionColor}>{step.caption}</Caption>
        </div>
      }
    >
      <Reveal
        at={0.6}
        style={{
          marginTop: 40,
          padding: "24px 0",
          borderRadius: 20,
          backgroundColor: ff.panel,
          fontFamily: ff.mono,
          fontSize: 32,
          whiteSpace: "pre",
        }}
      >
        {CODE.map((line, i) => (
          <div
            key={line}
            style={{
              padding: "8px 28px",
              backgroundColor: i === step.line ? "#2A3550" : "transparent",
              borderLeft: `6px solid ${i === step.line ? ff.cap : "transparent"}`,
              color: i === step.line ? ff.ink : ff.muted,
            }}
          >
            {line}
          </div>
        ))}
      </Reveal>
      <Reveal
        at={1}
        style={{ marginTop: 40, fontSize: 56, fontWeight: 800 }}
      >
        value(<M>f</M>) ={" "}
        <span style={{ color: ff.flow }}>{step.value}</span>
      </Reveal>
    </SplitScene>
  );
};

export const CorrectnessScene: React.FC = () => {
  const t = useSec();
  return (
    <SplitScene
      kicker="Correctness"
      title="Why the answer is optimal"
      visual={
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <NetworkGraph
            style={{ width: 860 }}
            edges={flowEdges(FINAL, cutStyle(["s"]).edge)}
            nodes={cutStyle(["s"]).nodes}
          />
          <Caption color={ff.sSide} opacity={prog(t, 5, 6)}>
            S→T edges full, T→S edges empty
          </Caption>
        </div>
      }
    >
      <Bullet at={1} color={ff.sSide}>
        <b>Lemma 4:</b> no augmenting path in{" "}
        <M>
          G<sub>f</sub>
        </M>
        . Let <M>S</M> = reachable(
        <M>
          G<sub>f</sub>
        </M>
        ).
      </Bullet>
      <Bullet at={4} color={ff.sSide}>
        Every edge <M>S → T</M> has{" "}
        <M>
          c<sub>f</sub> = 0
        </M>
        : saturated, with no flow back. So value(<M>f</M>) ={" "}
        <M>c(S, V ∖ S)</M>
      </Bullet>
      <Bullet at={8} color={ff.cap}>
        With Lemma 3: <M>f</M> is a max flow, <M>(S, V ∖ S)</M> is a min cut
      </Bullet>
      <Bullet at={11.5} color={ff.residual}>
        Lemma 5 keeps <M>f</M> a valid flow every iteration ⇒ <i>if</i> it
        terminates, it returns a maximum flow
      </Bullet>
    </SplitScene>
  );
};

export const IntegerScene: React.FC = () => {
  const t = useSec();
  const value = interpolate(t, [3, 4, 6, 7], [0, 3, 3, 5], clamp);
  return (
    <SplitScene
      kicker="Integer capacities"
      title="Guaranteed to stop"
      visual={
        <DualityChart
          value={value}
          cuts={interpolate(t, [1, 2.5], [0, 3], clamp)}
          meet={prog(t, 7.5, 8.5)}
        />
      }
    >
      <Bullet at={1}>
        By induction, every flow value and residual capacity stays an integer
      </Bullet>
      <Bullet at={4} color={ff.cap}>
        So each iteration adds <M>δ ≥ 1</M>, and max flow is finite
      </Bullet>
      <FormulaBox at={7.5} color={ff.sSide}>
        <b style={{ fontFamily: ff.font, fontStyle: "normal" }}>Lemma 6</b>
        <br />
        terminates with an <i>integer</i> maximum flow
      </FormulaBox>
      <Reveal at={10.5} style={{ marginTop: 26, color: ff.muted }}>
        Bonus: every integer instance has an integer max flow.
      </Reveal>
    </SplitScene>
  );
};

export const OutroScene: React.FC = () => {
  const t = useSec();
  const items: [string, string][] = [
    ["Flow ≤ any cut", ff.cap],
    ["Residual network shows what can change", ff.residual],
    ["Augment until t is unreachable", ff.flow],
    ["Then max flow = min cut", ff.sSide],
  ];
  return (
    <AbsoluteFill
      style={{
        backgroundColor: ff.bg,
        fontFamily: ff.font,
        color: ff.ink,
        justifyContent: "center",
        padding: "0 220px",
      }}
    >
      <Reveal at={0.2} style={{ fontSize: 96, fontWeight: 800, letterSpacing: -2 }}>
        Recap
      </Reveal>
      {items.map(([text, color], i) => (
        <Reveal
          key={text}
          at={0.8 + i * 0.9}
          style={{
            fontSize: 58,
            fontWeight: 600,
            marginTop: 30,
            display: "flex",
            gap: 30,
            alignItems: "center",
          }}
        >
          <span
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: color,
              color: ff.bg,
              fontSize: 36,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: prog(t, 0.8 + i * 0.9, 1.2 + i * 0.9),
            }}
          >
            {i + 1}
          </span>
          {text}
        </Reveal>
      ))}
    </AbsoluteFill>
  );
};
