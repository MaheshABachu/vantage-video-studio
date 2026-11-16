import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { useVideoConfig } from "remotion";
import {
  CutScene,
  FlowScene,
  NetFlowScene,
  NetworkScene,
  TitleScene,
} from "./scenes1";
import {
  AugmentScene,
  CancelScene,
  DualityScene,
  ResidualScene,
} from "./scenes2";
import {
  AlgorithmScene,
  CorrectnessScene,
  IntegerScene,
  OutroScene,
} from "./scenes3";

export const FordFulkersonVideo: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence
        name="Title"
        durationInFrames={150}
        premountFor={fps}
      >
        <TitleScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Flow network"
        durationInFrames={390}
        premountFor={fps}
      >
        <NetworkScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Flows"
        durationInFrames={480}
        premountFor={fps}
      >
        <FlowScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Cuts"
        durationInFrames={540}
        premountFor={fps}
      >
        <CutScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Net flow"
        durationInFrames={480}
        premountFor={fps}
      >
        <NetFlowScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Flow vs cut"
        durationInFrames={480}
        premountFor={fps}
      >
        <DualityScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Residual network"
        durationInFrames={450}
        premountFor={fps}
      >
        <ResidualScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Augmenting paths"
        durationInFrames={420}
        premountFor={fps}
      >
        <AugmentScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Add and cancel"
        durationInFrames={450}
        premountFor={fps}
      >
        <CancelScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Algorithm"
        durationInFrames={720}
        premountFor={fps}
      >
        <AlgorithmScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Correctness"
        durationInFrames={480}
        premountFor={fps}
      >
        <CorrectnessScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Integer capacities"
        durationInFrames={420}
        premountFor={fps}
      >
        <IntegerScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Recap"
        durationInFrames={180}
        premountFor={fps}
      >
        <OutroScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
