/**
 * Input props for <ShortVideo>. Built by pipeline/props.ts from a brief's script.json, data.json,
 * capture metadata, scene-timings.json and captions.json. No content is hardcoded in the template.
 * Plain TS (no React) so the pipeline can import it too.
 */
import type { ThemeName } from "../brand/theme";

export type Difficulty = "easy" | "medium" | "hard";

export interface FactView {
  id: string;
  label: string;
  value: string | number;
}

/** A question assembled from q<rank>.title / .difficulty / .frequency / .topics facts. */
export interface QuestionView {
  rank: number | null;
  title: string;
  difficulty: Difficulty | null;
  frequency: number | null;
  topics: string[];
}

export interface FocusView {
  description: string;
  /** Image px; null if the element was off-screen at capture time. */
  box: { x: number; y: number; w: number; h: number } | null;
}

export interface CaptureView {
  /** staticFile() path, e.g. "briefs/<id>/images/<capture>.png". */
  src: string;
  width: number;
  height: number;
  focus: FocusView[];
}

export type SceneView =
  | { type: "hook"; text: string }
  | { type: "captureFocus"; capture: CaptureView; focusIndex: number | null; caption: string | null }
  | { type: "statCallout"; stats: FactView[] }
  | { type: "rankedList"; title: string; questions: QuestionView[] }
  | { type: "questionCard"; question: QuestionView }
  | { type: "priceCompare"; prices: FactView[]; note: string | null }
  | { type: "adCard"; headline: string; subline: string | null };

export interface TimedScene {
  scene: SceneView;
  startSec: number;
  endSec: number;
}

export interface CaptionWord {
  text: string;
  startMs: number;
  endMs: number;
  pageBreakAfter?: boolean;
}

export interface ShortVideoProps {
  [key: string]: unknown;
  briefId: string;
  title: string;
  theme: ThemeName;
  /** Drives the accent hue (frequency bars, highlights). null = neutral accent. */
  company: string | null;
  scenes: TimedScene[];
  totalSec: number;
  /** staticFile() path to the voice track, or null (silent preview). */
  audio: string | null;
  captions: CaptionWord[];
}

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const MAX_SEC = 89;
