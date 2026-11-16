import { AbsoluteFill } from "remotion";
import {
  CAP,
  CUTS,
  cutStyle,
  FINAL,
  flowEdges,
  NetworkGraph,
  type EdgeSpec,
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
import { ff } from "./theme";

const graphStyle = { width: 880 };

export const TitleScene: React.FC = () => {
  const t = useSec();
  const edges: EdgeSpec[] = flowEdges(FINAL, () => ({ label: undefined })).map(
    (e, i) => ({ ...e, draw: prog(t, 0.3 + i * 0.25, 1.3 + i * 0.25) }),
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: ff.bg,
        fontFamily: ff.font,
        color: ff.ink,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <NetworkGraph
        edges={edges}
        style={{ position: "absolute", width: 1500, opacity: 0.22 }}
      />
      <Reveal at={0.4} style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: 6,
            color: ff.flow,
            textTransform: "uppercase",
          }}
        >
          Network flow
        </div>
        <div
          style={{
            fontSize: 150,
            fontWeight: 800,
            letterSpacing: -4,
            marginTop: 10,
          }}
        >
          Ford–Fulkerson
        </div>
      </Reveal>
      <Reveal at={1.4} style={{ fontSize: 56, color: ff.muted, marginTop: 20 }}>
        <span style={{ color: ff.flow, fontWeight: 700 }}>Maximum flow</span>
        {" = "}
        <span style={{ color: ff.cap, fontWeight: 700 }}>minimum cut</span>
      </Reveal>
    </AbsoluteFill>
  );
};

export const NetworkScene: React.FC = () => {
  const t = useSec();
  const reverse = prog(t, 9, 10);
  const edges: EdgeSpec[] = CAP.map(({ from, to, c }, i) => ({
    from,
    to,
    label: String(c),
    color: ff.line,
    labelColor: ff.cap,
    draw: prog(t, 3.5 + i * 0.3, 4.5 + i * 0.3),
    bend: from === "a" && to === "b" ? reverse * 22 : 0,
  }));
  edges.push({
    from: "b",
    to: "a",
    label: "0",
    bend: 22,
    dashed: true,
    color: ff.muted,
    opacity: reverse,
  });
  const glow = prog(t, 1.2, 2);

  return (
    <SplitScene
      kicker="Flow networks"
      title="A directed graph with capacities"
      visual={
        <NetworkGraph
          style={graphStyle}
          edges={edges}
          nodes={{
            s: { color: ff.sSide, glow },
            t: { color: ff.tSide, glow },
            a: { opacity: prog(t, 0.5, 1.2) },
            b: { opacity: prog(t, 0.5, 1.2) },
          }}
        />
      }
    >
      <Bullet at={1.2}>
        Two special vertices: source <M color={ff.sSide}>s</M> and sink{" "}
        <M color={ff.tSide}>t</M>
      </Bullet>
      <Bullet at={3.5} color={ff.cap}>
        Each edge <M>(u, v)</M> has a capacity <M>c(u, v) ≥ 0</M>
      </Bullet>
      <Bullet at={6.5}>No self-loops</Bullet>
      <Bullet at={9} color={ff.muted}>
        If <M>(u, v)</M> is an edge, assume <M>(v, u)</M> is too — add it with{" "}
        <M>c(v, u) = 0</M> if needed
      </Bullet>
    </SplitScene>
  );
};

export const FlowScene: React.FC = () => {
  const t = useSec();
  const appear = prog(t, 0.8, 1.6);
  const focus: NodeId | null = t >= 5 && t < 8 ? "a" : t >= 8 && t < 11 ? "b" : null;
  const touches = (from: NodeId, to: NodeId) =>
    focus === null || from === focus || to === focus;

  return (
    <SplitScene
      kicker="Flows"
      title="Moving stuff from s to t"
      visual={
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <NetworkGraph
            style={graphStyle}
            edges={flowEdges(FINAL, (from, to) => ({
              opacity: appear * (touches(from, to) ? 1 : 0.2),
            }))}
            nodes={
              focus ? { [focus]: { color: ff.flow, glow: 1 } } : undefined
            }
          />
          <Caption opacity={focus ? 1 : 0}>
            {focus === "b" ? (
              <>
                into <M>b</M>: 2 + 1 = 3 = out of <M>b</M>: 3
              </>
            ) : (
              <>
                into <M>a</M>: 3 = out of <M>a</M>: 1 + 2 = 3
              </>
            )}
          </Caption>
        </div>
      }
    >
      <Bullet at={1}>
        A flow assigns each edge a value <M>f(u, v)</M>, shown as{" "}
        <M color={ff.flow}>f</M>/<M>c</M>
      </Bullet>
      <Bullet at={2.5} color={ff.cap}>
        <b>Capacity:</b> <M>0 ≤ f(u, v) ≤ c(u, v)</M>
      </Bullet>
      <Bullet at={5}>
        <b>Conservation:</b> at every <M>v ≠ s, t</M>, flow in = flow out
      </Bullet>
      <Bullet at={11.5} color={ff.muted}>
        <M>f(X, Y)</M> = total flow on edges from set <M>X</M> to set <M>Y</M>.
        The all-zeros flow is always valid.
      </Bullet>
    </SplitScene>
  );
};

const CutChips: React.FC<{ active: number; showMin: boolean; t: number }> = ({
  active,
  showMin,
  t,
}) => (
  <div style={{ display: "flex", gap: 18, justifyContent: "center" }}>
    {CUTS.map((c, i) => {
      const isMin = showMin && c.cap === 5;
      return (
        <div
          key={c.name}
          style={{
            padding: "12px 22px",
            borderRadius: 14,
            fontSize: 30,
            fontWeight: 700,
            border: `3px solid ${isMin ? ff.sSide : i === active ? ff.cap : ff.line}`,
            color: i === active || isMin ? ff.ink : ff.muted,
            backgroundColor: ff.panel,
            opacity: prog(t, 3 + i * 3, 3.4 + i * 3) * 0.7 + 0.3,
          }}
        >
          <M>S</M> = {c.name} → {c.cap}
        </div>
      );
    })}
  </div>
);

export const CutScene: React.FC = () => {
  const t = useSec();
  const idx = Math.max(0, Math.min(3, Math.floor((t - 3) / 3)));
  const cut = CUTS[idx];
  const { nodes, edge } = cutStyle(cut.S);
  const show = prog(t, 0.8, 1.6);
  const showMin = t >= 15.5;

  return (
    <SplitScene
      kicker="Cuts"
      title="Split the vertices in two"
      visual={
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 26,
            opacity: show,
          }}
        >
          <NetworkGraph
            style={graphStyle}
            nodes={nodes}
            edges={CAP.map(({ from, to, c }) => ({
              from,
              to,
              label: String(c),
              ...edge(from, to),
            }))}
          />
          <Caption color={ff.cap}>
            capacity of <M>S</M> = {cut.name}: {cut.capSum}
          </Caption>
          <CutChips active={idx} showMin={showMin} t={t} />
        </div>
      }
    >
      <Bullet at={1} color={ff.sSide}>
        A cut <M>(S, T)</M> partitions <M>V</M> with{" "}
        <M color={ff.sSide}>s ∈ S</M>, <M color={ff.tSide}>t ∈ T</M>
      </Bullet>
      <Bullet at={4}>
        How many? Every other vertex picks a side:{" "}
        <M>
          2<sup>|V| − 2</sup>
        </M>{" "}
        cuts
      </Bullet>
      <Bullet at={7} color={ff.cap}>
        <b>Capacity</b> = sum of <M>c(u, v)</M> over edges from{" "}
        <M>S</M> to <M>T</M> only
      </Bullet>
      <Bullet at={15.5} color={ff.sSide}>
        <b>Minimum cut:</b> least capacity. Finitely many cuts, so one always
        exists.
      </Bullet>
    </SplitScene>
  );
};

export const NetFlowScene: React.FC = () => {
  const t = useSec();
  const idx = Math.max(0, Math.min(3, Math.floor((t - 6) / 2.5)));
  const cut = CUTS[idx];
  const { nodes, edge } = cutStyle(cut.S);
  const show = prog(t, 6, 6.6);

  return (
    <SplitScene
      kicker="Net flow across a cut"
      title="Every cut sees the same flow"
      visual={
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <NetworkGraph
            style={graphStyle}
            nodes={show > 0 ? nodes : undefined}
            edges={flowEdges(FINAL, (from, to) =>
              show > 0 ? { ...edge(from, to), flowing: true } : {},
            )}
          />
          <Caption color={ff.flow} opacity={show}>
            <M>S</M> = {cut.name}: &nbsp;{cut.flowSum}
          </Caption>
        </div>
      }
    >
      <FormulaBox at={1}>
        net flow = <span style={{ color: ff.cap }}>f(S, T)</span> −{" "}
        <span style={{ color: ff.tSide }}>f(T, S)</span>
      </FormulaBox>
      <Bullet at={3}>
        <b>Lemma 1:</b> moving one vertex <M>v</M> across the cut doesn&apos;t
        change it — conservation at <M>v</M>
      </Bullet>
      <Bullet at={6}>
        <b>Lemma 2:</b> so net flow is equal across <i>all</i> cuts
      </Bullet>
      <Bullet at={10} color={ff.cap}>
        <b>Value</b> of <M>f</M> = net flow out of <M>s</M> = net flow across
        any cut. Here: <b style={{ color: ff.flow }}>5</b>
      </Bullet>
    </SplitScene>
  );
};
