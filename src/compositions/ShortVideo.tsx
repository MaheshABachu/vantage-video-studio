import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import { BrandProvider, useBrand } from "./brand/BrandContext";
import { Logo } from "./brand/Logo";
import { companyHue, withAlpha } from "./brand/theme";
import { Captions } from "./components/Captions";
import { AdCard } from "./scenes/AdCard";
import { CaptureFocus } from "./scenes/CaptureFocus";
import { Hook } from "./scenes/Hook";
import { PriceCompare } from "./scenes/PriceCompare";
import { QuestionCard } from "./scenes/QuestionCard";
import { RankedList } from "./scenes/RankedList";
import { StatCallout } from "./scenes/StatCallout";
import { exitFade } from "./short/layout";
import { FPS, MAX_SEC, type SceneView, type ShortVideoProps } from "./short/props";

/** 9:16 short built entirely from props (see short/props.ts). All styling comes from theme.ts. */
export const ShortVideo: React.FC<ShortVideoProps> = (props) => (
  <BrandProvider theme={props.theme}>
    <Video {...props} />
  </BrandProvider>
);

const Video: React.FC<ShortVideoProps> = ({ scenes, audio, captions, company, theme }) => {
  const { p } = useBrand();
  const { fps, durationInFrames } = useVideoConfig();
  const hue = company ? companyHue(company, theme) : p.accent;
  const isAd = (i: number) => scenes[i]?.scene.type === "adCard";

  return (
    <AbsoluteFill style={{ background: p.bg }}>
      <Backdrop hue={hue} />
      {scenes.map((s, i) => {
        const from = Math.round(s.startSec * fps);
        const to = i === scenes.length - 1 ? durationInFrames : Math.round(scenes[i + 1].startSec * fps);
        if (to <= from) return null;
        return (
          <Sequence key={i} from={from} durationInFrames={to - from} name={`${i} ${s.scene.type}`} premountFor={fps}>
            <SceneFrame last={i === scenes.length - 1}>
              <SceneSwitch scene={s.scene} company={company} hue={hue} />
            </SceneFrame>
          </Sequence>
        );
      })}
      <TopBar hidden={scenes.map((s, i) => (isAd(i) ? [Math.round(s.startSec * fps), durationInFrames] : null)).filter(Boolean) as [number, number][]} />
      <Captions captions={captions} hue={hue} />
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};

const SceneSwitch: React.FC<{ scene: SceneView; company: string | null; hue: string }> = ({ scene, company, hue }) => {
  switch (scene.type) {
    case "hook":
      return <Hook text={scene.text} company={company} hue={hue} />;
    case "captureFocus":
      return <CaptureFocus capture={scene.capture} focusIndex={scene.focusIndex} caption={scene.caption} hue={hue} />;
    case "statCallout":
      return <StatCallout stats={scene.stats} hue={hue} />;
    case "rankedList":
      return <RankedList title={scene.title} questions={scene.questions} hue={hue} />;
    case "questionCard":
      return <QuestionCard question={scene.question} hue={hue} />;
    case "priceCompare":
      return <PriceCompare prices={scene.prices} note={scene.note} hue={hue} />;
    case "adCard":
      return <AdCard headline={scene.headline} subline={scene.subline} hue={hue} />;
  }
};

/** Fades each scene out at its end (except the last, which holds). */
const SceneFrame: React.FC<{ last: boolean; children: React.ReactNode }> = ({ last, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return <AbsoluteFill style={{ opacity: last ? 1 : exitFade(frame, durationInFrames) }}>{children}</AbsoluteFill>;
};

const Backdrop: React.FC<{ hue: string }> = ({ hue }) => {
  const frame = useCurrentFrame();
  const { p } = useBrand();
  const drift = Math.sin(frame / 90) * 60;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(1100px 900px at ${540 + drift}px 260px, ${withAlpha(hue, 0.16)}, transparent 70%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${withAlpha(p.text, 0.035)} 2px, transparent 2px), linear-gradient(90deg, ${withAlpha(p.text, 0.035)} 2px, transparent 2px)`,
          backgroundSize: "120px 120px",
          maskImage: "linear-gradient(to bottom, black, transparent 75%)",
        }}
      />
    </AbsoluteFill>
  );
};

const TopBar: React.FC<{ hidden: [number, number][] }> = ({ hidden }) => {
  const frame = useCurrentFrame();
  if (hidden.some(([a, b]) => frame >= a && frame < b)) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 84, display: "flex", justifyContent: "center" }}>
      <Logo size={20} />
    </div>
  );
};

export const calculateShortMetadata: CalculateMetadataFunction<ShortVideoProps> = ({ props }) => ({
  durationInFrames: Math.max(1, Math.ceil(Math.min(props.totalSec, MAX_SEC) * FPS)),
  fps: FPS,
});
