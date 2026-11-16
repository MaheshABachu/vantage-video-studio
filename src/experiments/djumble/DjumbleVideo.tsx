import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { useVideoConfig } from "remotion";
import { AnalyticsScene } from "./AnalyticsScene";
import { AuthorizationScene } from "./AuthorizationScene";
import { AutoScheduleScene } from "./AutoScheduleScene";
import { CallOutScene } from "./CallOutScene";
import { CtaScene } from "./CtaScene";
import { IntroScene } from "./IntroScene";
import { SupervisionScene } from "./SupervisionScene";
import { ViewsScene } from "./ViewsScene";

export const DjumbleVideo: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence
        name="Intro"
        durationInFrames={120}
        premountFor={fps}
      >
        <IntroScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Auto schedule"
        durationInFrames={150}
        premountFor={fps}
      >
        <AutoScheduleScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Call-out"
        durationInFrames={150}
        premountFor={fps}
      >
        <CallOutScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Supervision"
        durationInFrames={150}
        premountFor={fps}
      >
        <SupervisionScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Authorizations"
        durationInFrames={150}
        premountFor={fps}
      >
        <AuthorizationScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Views"
        durationInFrames={150}
        premountFor={fps}
      >
        <ViewsScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={slide({ direction: "from-right" })}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Analytics"
        durationInFrames={150}
        premountFor={fps}
      >
        <AnalyticsScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 15 })}
      />
      <TransitionSeries.Sequence
        name="Call to action"
        durationInFrames={120}
        premountFor={fps}
      >
        <CtaScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
