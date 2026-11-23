/**
 * Captures the live Vantage site for a brief, following plan.json `captures`.
 *
 *   npx tsx pipeline/capture.ts <brief-id> [--force] [--only=<capture-id>] [--headed]
 *
 * For each capture: open a logged-in session (test account) in the requested theme/viewport,
 * run the steps, hide personal UI (site-map.json alwaysHide + any `hide` steps), refuse to save
 * if personal info is still visible, then write:
 *   captures/<id>.png    viewport screenshot at deviceScaleFactor 2
 *   captures/<id>.json   focus boxes (image px, for zooms) + visible text of each focus element
 *                        (for cross-checking numbers against the DB)
 *
 * Resumable: captures whose .png and .json exist are skipped unless --force / --only.
 */
import fs from "node:fs";
import path from "node:path";
import type { Locator, Page } from "playwright";
import { z } from "zod";
import { assertBrief, briefPaths, clearStep, markStep, parseArgs, readJson, writeJson } from "./brief";
import { env, requireEnv } from "./config";
import { dismissOnboarding, hidePersonal, openSession, personalHideRules, type HideRule } from "./vantage";
import { BriefPlan, type CapturePlan, type CaptureStep } from "./types";

const SCALE = 2;
const SETTLE_MS = 1200; // logos, chart animations, fonts
const STEP_TIMEOUT = 20_000;

export const CaptureMeta = z.object({
  id: z.string(),
  file: z.string(),
  capturedAt: z.string(),
  theme: z.enum(["light", "dark"]),
  viewport: z.object({ w: z.number(), h: z.number() }),
  scale: z.number(),
  image: z.object({ w: z.number(), h: z.number() }),
  focus: z.array(
    z.object({
      selector: z.string(),
      description: z.string(),
      /** Bounding box in image pixels (CSS px × scale), clipped to the screenshot; null if not found / off-screen. */
      box: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }).nullable(),
      text: z.string(),
    }),
  ),
});
export type CaptureMeta = z.infer<typeof CaptureMeta>;

const loc = (page: Page, selector: string): Locator => page.locator(selector).first();

async function runStep(page: Page, step: CaptureStep, extraHide: HideRule[]) {
  switch (step.action) {
    case "goto":
      await page.goto(new URL(step.url, env.VANTAGE_URL).toString(), { waitUntil: "domcontentloaded" });
      await dismissOnboarding(page);
      return;
    case "click":
      await loc(page, step.selector).click({ timeout: STEP_TIMEOUT });
      return;
    case "fill":
      await loc(page, step.selector).fill(step.value, { timeout: STEP_TIMEOUT });
      return;
    case "select":
      await loc(page, step.selector).selectOption(step.value, { timeout: STEP_TIMEOUT });
      return;
    case "press":
      await page.keyboard.press(step.key);
      return;
    case "waitFor":
      await loc(page, step.selector).waitFor({ state: step.state, timeout: STEP_TIMEOUT });
      return;
    case "wait":
      await page.waitForTimeout(step.ms);
      return;
    case "scrollTo":
      await loc(page, step.selector).scrollIntoViewIfNeeded({ timeout: STEP_TIMEOUT });
      return;
    case "hide":
      extraHide.push(...step.selectors.map((selector) => ({ selector, mode: "blank" as const })));
      return;
  }
}

/** Throws if anything personal is still visible in the viewport. */
async function assertNoPersonalInfo(page: Page) {
  const leaks: string[] = [];
  for (const { selector } of personalHideRules()) {
    const n = await page.locator(selector).count();
    for (let i = 0; i < n; i++) {
      if (await page.locator(selector).nth(i).isVisible()) leaks.push(selector);
    }
  }
  const { TEST_ACCOUNT_EMAIL } = requireEnv("TEST_ACCOUNT_EMAIL");
  const text = (await page.locator("body").innerText()).toLowerCase();
  const local = TEST_ACCOUNT_EMAIL.toLowerCase().split("@")[0];
  if (text.includes(TEST_ACCOUNT_EMAIL.toLowerCase()) || (local.length >= 5 && text.includes(local))) {
    leaks.push("test account email/username in page text");
  }
  if (leaks.length) throw new Error(`personal info still visible: ${[...new Set(leaks)].join(", ")}`);
}

function lintPlaceholders(c: CapturePlan) {
  const blob = JSON.stringify([c.steps, c.focus ?? []]);
  const m = blob.match(/<(Company|Topic|Label)>/);
  if (m) throw new Error(`capture "${c.id}": unfilled placeholder ${m[0]} from site-map.json`);
}

async function captureOne(c: CapturePlan, outDir: string, headed: boolean): Promise<CaptureMeta> {
  if (c.output === "video") throw new Error(`capture "${c.id}": output "video" is not supported yet; use "screenshot"`);
  lintPlaceholders(c);
  const theme = c.theme ?? "dark";
  const session = await openSession({ theme, viewport: c.viewport, scale: SCALE, headless: !headed });
  try {
    const { page } = session;
    const extraHide: HideRule[] = [];
    for (const [i, step] of c.steps.entries()) {
      try {
        await runStep(page, step, extraHide);
      } catch (e) {
        throw new Error(`capture "${c.id}" step ${i} (${JSON.stringify(step)}): ${(e as Error).message.split("\n")[0]}`);
      }
    }
    await hidePersonal(page, extraHide);
    await page.waitForTimeout(SETTLE_MS);
    await assertNoPersonalInfo(page);

    const file = `${c.id}.png`;
    await page.screenshot({ path: path.join(outDir, file) });

    const image = { w: c.viewport.w * SCALE, h: c.viewport.h * SCALE };
    const focus: CaptureMeta["focus"] = [];
    for (const f of c.focus ?? []) {
      const el = loc(page, f.selector);
      const found = (await el.count()) > 0;
      const bb = found ? await el.boundingBox() : null;
      let box: CaptureMeta["focus"][number]["box"] = null;
      if (bb) {
        const x0 = Math.max(0, bb.x), y0 = Math.max(0, bb.y);
        const x1 = Math.min(c.viewport.w, bb.x + bb.width), y1 = Math.min(c.viewport.h, bb.y + bb.height);
        if (x1 > x0 && y1 > y0) box = { x: Math.round(x0 * SCALE), y: Math.round(y0 * SCALE), w: Math.round((x1 - x0) * SCALE), h: Math.round((y1 - y0) * SCALE) };
      }
      const text = found ? (await el.innerText().catch(() => "")).replace(/\n{3,}/g, "\n\n").trim().slice(0, 4000) : "";
      if (!box) console.warn(`  warn: focus "${f.selector}" ${found ? "is off-screen" : "not found"} in ${c.id}`);
      focus.push({ selector: f.selector, description: f.description, box, text });
    }

    return { id: c.id, file, capturedAt: new Date().toISOString(), theme, viewport: c.viewport, scale: SCALE, image, focus };
  } finally {
    await session.close();
  }
}

export async function capture(briefId: string, opts: { force?: boolean; only?: string; headed?: boolean } = {}) {
  const p = briefPaths(briefId);
  const plan = readJson(p.plan, BriefPlan);
  fs.mkdirSync(p.captures, { recursive: true });
  if (opts.only && !plan.captures.some((c) => c.id === opts.only)) throw new Error(`plan.json has no capture "${opts.only}"`);

  const failures: string[] = [];
  let took = 0;
  for (const c of plan.captures) {
    const png = path.join(p.captures, `${c.id}.png`);
    const meta = path.join(p.captures, `${c.id}.json`);
    const redo = opts.only ? opts.only === c.id : opts.force || !fs.existsSync(png) || !fs.existsSync(meta);
    if (!redo) {
      console.log(`skip  ${c.id}`);
      continue;
    }
    try {
      const m = await captureOne(c, p.captures, !!opts.headed);
      writeJson(meta, m);
      took++;
      console.log(`saved captures/${m.file}  (${m.focus.filter((f) => f.box).length}/${m.focus.length} focus boxes)`);
    } catch (e) {
      // Never leave a stale or unsafe image behind.
      fs.rmSync(png, { force: true });
      fs.rmSync(meta, { force: true });
      failures.push((e as Error).message);
      console.error(`FAIL  ${c.id}: ${(e as Error).message}`);
    }
  }
  if (failures.length) throw new Error(`${failures.length} capture(s) failed`);
  markStep(briefId, "capture");
  if (took) clearStep(briefId, "01-validate");
}

if (require.main === module) {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  capture(assertBrief(rest[0]), { force: flags.force === "true", only: flags.only, headed: flags.headed === "true" }).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
