import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { useVideoConfig } from "remotion";
import { UberCtaScene } from "./CtaScene";
import { HookScene } from "./HookScene";
import { RankScene } from "./RankScene";
import { RevealScene } from "./RevealScene";
import { TopicScene } from "./TopicScene";

// 9:16 TikTok. Total = sum(sequences) - 6 transitions * 12 = 1055 - 72 = 983 frames.
export const UberVideo: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = linearTiming({ durationInFrames: 12 });

  return (
    <TransitionSeries>
      <TransitionSeries.Sequence name="Hook" durationInFrames={115} premountFor={fps}>
        <HookScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={t} />
      <TransitionSeries.Sequence name="#5" durationInFrames={120} premountFor={fps}>
        <RankScene
          rank={5}
          title="Find the Safest Path in a Grid"
          difficulty="Medium"
          topics={["Binary Search", "BFS", "Heap", "Union-Find"]}
          freq={80}
          hint="Multi-source BFS + binary search"
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={t} />
      <TransitionSeries.Sequence name="#4" durationInFrames={120} premountFor={fps}>
        <RankScene
          rank={4}
          title="Squares of a Sorted Array"
          difficulty="Easy"
          topics={["Array", "Sorting", "Two Pointers"]}
          freq={80}
          hint="Two pointers from both ends"
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={t} />
      <TransitionSeries.Sequence name="#3" durationInFrames={120} premountFor={fps}>
        <RankScene
          rank={3}
          title="Minimum Edge Reversals So Every Node Is Reachable"
          difficulty="Hard"
          topics={["DFS", "BFS", "Dynamic Programming", "Graph"]}
          freq={80}
          hint="Re-rooting DP on a tree"
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={t} />
      <TransitionSeries.Sequence name="#2" durationInFrames={120} premountFor={fps}>
        <RankScene
          rank={2}
          title="Final Prices With a Special Discount in a Shop"
          difficulty="Easy"
          topics={["Array", "Monotonic Stack", "Stack"]}
          freq={85.5}
          hint="Monotonic stack, one pass"
        />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={t} />
      <TransitionSeries.Sequence name="Topics" durationInFrames={130} premountFor={fps}>
        <TopicScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={t} />
      <TransitionSeries.Sequence name="#1 reveal" durationInFrames={200} premountFor={fps}>
        <RevealScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={t} />
      <TransitionSeries.Sequence name="CTA" durationInFrames={130} premountFor={fps}>
        <UberCtaScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
