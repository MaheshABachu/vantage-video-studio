import { z } from "zod";

/* ----------------------------------------------------------------------------
 * Facts — every number, name or claim in a video must be one of these.
 * -------------------------------------------------------------------------- */

export const FactSource = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("sql"),
    /** Exact query text that produced the value (as run by db.ts). */
    query: z.string().min(1),
    /** ISO timestamp of when the query ran. */
    ranAt: z.string().datetime(),
  }),
  z.object({
    kind: z.literal("capture"),
    /** Path relative to the brief folder, e.g. "captures/google-list.png". */
    file: z.string().min(1),
  }),
  z.object({ kind: z.literal("site.md") }),
]);
export type FactSource = z.infer<typeof FactSource>;

export const Fact = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-_.]*$/, "fact ids: lowercase, digits, - _ ."),
  label: z.string().min(1),
  value: z.union([z.string(), z.number()]),
  source: FactSource,
});
export type Fact = z.infer<typeof Fact>;

export const DataFile = z.object({
  facts: z.array(Fact),
  /** Mismatches found when cross-checking captures against the DB. */
  notes: z.array(z.string()).default([]),
});
export type DataFile = z.infer<typeof DataFile>;

/* ----------------------------------------------------------------------------
 * Capture plans — what capture.ts does in the logged-in site.
 * -------------------------------------------------------------------------- */

const Selector = z.string().min(1);

export const CaptureStep = z.discriminatedUnion("action", [
  z.object({ action: z.literal("goto"), url: z.string() }),
  z.object({ action: z.literal("click"), selector: Selector }),
  z.object({ action: z.literal("fill"), selector: Selector, value: z.string() }),
  z.object({ action: z.literal("select"), selector: Selector, value: z.string() }),
  z.object({ action: z.literal("press"), key: z.string() }),
  z.object({ action: z.literal("waitFor"), selector: Selector, state: z.enum(["visible", "hidden"]).default("visible") }),
  z.object({ action: z.literal("wait"), ms: z.number().int().min(0).max(30_000) }),
  z.object({ action: z.literal("scrollTo"), selector: Selector }),
  /** Hide elements (CSS injection) before the shot — preferred redaction. */
  z.object({ action: z.literal("hide"), selectors: z.array(Selector).min(1) }),
]);
export type CaptureStep = z.infer<typeof CaptureStep>;

export const CapturePlan = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-_]*$/),
  route: z.string(),
  steps: z.array(CaptureStep),
  viewport: z.object({ w: z.number().int().positive(), h: z.number().int().positive() }),
  output: z.enum(["screenshot", "video"]),
  theme: z.enum(["light", "dark"]).optional(),
  focus: z.array(z.object({ selector: Selector, description: z.string() })).optional(),
  /** Fallback blur boxes (px, in capture coordinates) applied in step 02. */
  redact: z.array(z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() })).optional(),
});
export type CapturePlan = z.infer<typeof CapturePlan>;

/** plan.json — written by Claude Code from data-model.md + site-map.json. */
export const BriefPlan = z.object({
  queries: z.array(
    z.object({
      id: z.string(),
      purpose: z.string(),
      /** A named query from db.ts, or raw SELECT text. */
      named: z.string().optional(),
      params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
      sql: z.string().optional(),
    }),
  ),
  captures: z.array(CapturePlan),
});
export type BriefPlan = z.infer<typeof BriefPlan>;

/* ----------------------------------------------------------------------------
 * Video script.
 * -------------------------------------------------------------------------- */

export const Scene = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hook"), text: z.string().min(1) }),
  /** Zoom into a real UI capture. */
  z.object({
    type: z.literal("captureFocus"),
    captureId: z.string(),
    focusIndex: z.number().int().min(0).optional(),
    caption: z.string().optional(),
  }),
  /** Big animated numbers. `labels` (one per fact) override the on-screen label; default = fact label. */
  z.object({ type: z.literal("statCallout"), factIds: z.array(z.string()).min(1).max(3), labels: z.array(z.string()).optional() }),
  /** Rebuilt natively in Vantage style. */
  z.object({ type: z.literal("rankedList"), title: z.string(), factIds: z.array(z.string()).min(1).max(7) }),
  /** Single question: title, difficulty, topics, frequency. */
  z.object({ type: z.literal("questionCard"), factIds: z.array(z.string()).min(1) }),
  /** Price comparison: factIds = [old price (struck through), new price]; labels = who charges it; note = qualifier. */
  z.object({ type: z.literal("priceCompare"), factIds: z.array(z.string()).length(2), labels: z.array(z.string()).length(2), note: z.string().optional() }),
  /** Always last. */
  z.object({ type: z.literal("adCard"), headline: z.string().min(1), subline: z.string().optional() }),
]);
export type Scene = z.infer<typeof Scene>;

export const VideoScript = z
  .object({
    title: z.string().min(1),
    /** Per-video theme (Vantage has light and dark). */
    theme: z.enum(["light", "dark"]).default("dark"),
    /** Company the video is about (sets the accent hue, as on the site). Omit for cross-company videos. */
    company: z.string().optional(),
    scenes: z.array(Scene).min(2),
    sceneNarration: z.array(z.string()),
    captions: z.object({
      tiktok: z.string(),
      instagram: z.string(),
      youtubeTitle: z.string().max(100),
      youtubeDescription: z.string(),
    }),
    hashtags: z.array(z.string().regex(/^#\w+$/, "hashtags look like #word")),
  })
  .superRefine((s, ctx) => {
    if (s.sceneNarration.length !== s.scenes.length) {
      ctx.addIssue({
        code: "custom",
        path: ["sceneNarration"],
        message: `needs one entry per scene (${s.scenes.length}), got ${s.sceneNarration.length}`,
      });
    }
    const adIdx = s.scenes.findIndex((sc) => sc.type === "adCard");
    if (adIdx !== s.scenes.length - 1 || s.scenes.filter((sc) => sc.type === "adCard").length !== 1) {
      ctx.addIssue({ code: "custom", path: ["scenes"], message: "exactly one adCard, and it must be the last scene" });
    }
  });
export type VideoScript = z.infer<typeof VideoScript>;

/* ----------------------------------------------------------------------------
 * Brief status + idea backlog.
 * -------------------------------------------------------------------------- */

export const BriefStatus = z.object({
  status: z.enum(["draft", "scripted", "rendered", "posted"]),
  updatedAt: z.string().datetime(),
  /** Completed pipeline steps, for resumability. */
  steps: z.record(z.string(), z.object({ doneAt: z.string().datetime() })).default({}),
  error: z.string().optional(),
});
export type BriefStatus = z.infer<typeof BriefStatus>;

export const Idea = z.object({
  id: z.string(),
  title: z.string(),
  hook: z.string(),
  pillar: z.string(),
  dataSketch: z.string(),
  viewsSketch: z.string(),
  status: z.enum(["proposed", "approved", "rejected", "used"]),
  createdAt: z.string().datetime(),
  briefId: z.string().optional(),
});
export type Idea = z.infer<typeof Idea>;

export const Backlog = z.object({ ideas: z.array(Idea) });
export type Backlog = z.infer<typeof Backlog>;
