import { Composition, Folder } from "remotion";
import { MyComposition } from "./experiments/Composition";
import { FordFulkersonVideo } from "./experiments/fordfulkerson/FordFulkersonVideo";
import { TitleScene } from "./experiments/fordfulkerson/scenes1";
import { NetworkScene } from "./experiments/fordfulkerson/scenes1";
import { FlowScene } from "./experiments/fordfulkerson/scenes1";
import { CutScene } from "./experiments/fordfulkerson/scenes1";
import { NetFlowScene } from "./experiments/fordfulkerson/scenes1";
import { DualityScene } from "./experiments/fordfulkerson/scenes2";
import { ResidualScene } from "./experiments/fordfulkerson/scenes2";
import { AugmentScene } from "./experiments/fordfulkerson/scenes2";
import { CancelScene } from "./experiments/fordfulkerson/scenes2";
import { AlgorithmScene } from "./experiments/fordfulkerson/scenes3";
import { CorrectnessScene } from "./experiments/fordfulkerson/scenes3";
import { IntegerScene } from "./experiments/fordfulkerson/scenes3";
import { OutroScene } from "./experiments/fordfulkerson/scenes3";
import { AnalyticsScene } from "./experiments/djumble/AnalyticsScene";
import { AuthorizationScene } from "./experiments/djumble/AuthorizationScene";
import { AutoScheduleScene } from "./experiments/djumble/AutoScheduleScene";
import { CallOutScene } from "./experiments/djumble/CallOutScene";
import { CtaScene } from "./experiments/djumble/CtaScene";
import { DjumbleVideo } from "./experiments/djumble/DjumbleVideo";
import { IntroScene } from "./experiments/djumble/IntroScene";
import { SupervisionScene } from "./experiments/djumble/SupervisionScene";
import { ViewsScene } from "./experiments/djumble/ViewsScene";
import { UberVideo } from "./experiments/uber/UberVideo";
import { HookScene as UberHookScene } from "./experiments/uber/HookScene";
import { RankScene as UberRankScene } from "./experiments/uber/RankScene";
import { RevealScene as UberRevealScene } from "./experiments/uber/RevealScene";
import { UberCtaScene } from "./experiments/uber/CtaScene";
import { TopicScene as UberTopicScene } from "./experiments/uber/TopicScene";
import { BrandTestSheet } from "./compositions/BrandTestSheet";
import { calculateShortMetadata, ShortVideo } from "./compositions/ShortVideo";
import shortFixture from "./compositions/fixtures/short-fixture.json";
import type { ShortVideoProps } from "./compositions/short/props";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FordFulkerson"
        component={FordFulkersonVideo}
        durationInFrames={5460}
        fps={30}
        width={1920}
        height={1080}
      />
      <Folder name="FordFulkerson-scenes">
        <Composition
          id="FF-Title"
          component={TitleScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Network"
          component={NetworkScene}
          durationInFrames={390}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Flow"
          component={FlowScene}
          durationInFrames={480}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Cut"
          component={CutScene}
          durationInFrames={540}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-NetFlow"
          component={NetFlowScene}
          durationInFrames={480}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Duality"
          component={DualityScene}
          durationInFrames={480}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Residual"
          component={ResidualScene}
          durationInFrames={450}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Augment"
          component={AugmentScene}
          durationInFrames={420}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Cancel"
          component={CancelScene}
          durationInFrames={450}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Algorithm"
          component={AlgorithmScene}
          durationInFrames={720}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Correctness"
          component={CorrectnessScene}
          durationInFrames={480}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Integer"
          component={IntegerScene}
          durationInFrames={420}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="FF-Outro"
          component={OutroScene}
          durationInFrames={180}
          fps={30}
          width={1920}
          height={1080}
        />
      </Folder>
      <Composition
        id="DjumbleOverview"
        component={DjumbleVideo}
        durationInFrames={1035}
        fps={30}
        width={1920}
        height={1080}
      />
      <Folder name="Djumble-scenes">
        <Composition
          id="Intro"
          component={IntroScene}
          durationInFrames={120}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="AutoSchedule"
          component={AutoScheduleScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="CallOut"
          component={CallOutScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Supervision"
          component={SupervisionScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Authorizations"
          component={AuthorizationScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Views"
          component={ViewsScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Analytics"
          component={AnalyticsScene}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="CallToAction"
          component={CtaScene}
          durationInFrames={120}
          fps={30}
          width={1920}
          height={1080}
        />
      </Folder>
      <Composition
        id="UberTopQuestions"
        component={UberVideo}
        durationInFrames={983}
        fps={30}
        width={1080}
        height={1920}
      />
      <Folder name="Uber-scenes">
        <Composition
          id="Uber-Hook"
          component={UberHookScene}
          durationInFrames={115}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Uber-Rank"
          component={UberRankScene}
          durationInFrames={120}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{
            rank: 3,
            title: "Minimum Edge Reversals So Every Node Is Reachable",
            difficulty: "Hard" as const,
            topics: ["DFS", "BFS", "Dynamic Programming", "Graph"],
            freq: 80,
            hint: "Re-rooting DP on a tree",
          }}
        />
        <Composition
          id="Uber-Topics"
          component={UberTopicScene}
          durationInFrames={130}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Uber-Reveal"
          component={UberRevealScene}
          durationInFrames={200}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="Uber-CTA"
          component={UberCtaScene}
          durationInFrames={130}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
      <MyComposition />
      <Folder name="Studio">
        <Composition
          id="BrandTestSheet-dark"
          component={BrandTestSheet}
          durationInFrames={30}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ theme: "dark" as const }}
        />
        <Composition
          id="BrandTestSheet-light"
          component={BrandTestSheet}
          durationInFrames={30}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ theme: "light" as const }}
        />
      </Folder>
      <Composition
        id="ShortVideo"
        component={ShortVideo}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={shortFixture as ShortVideoProps}
        calculateMetadata={calculateShortMetadata}
      />
    </>
  );
};
