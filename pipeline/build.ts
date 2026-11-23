/**
 * Build pipeline: brief → final.mp4 + UPLOAD_KIT.md.
 *
 *   npm run build -- <brief-id> [<brief-id> …]
 *   npm run build -- --all-ready          every brief whose status is "scripted"
 *   options: --force (redo every step)  --from=<step> (redo from that step on, e.g. --from=03-tts)
 *            --no-open (don't open Explorer at the end)
 *
 * Steps: 01-validate → 02-prepare-images → 03-tts → 04-transcribe → 05-render → 06-upload-kit.
 * Every step caches its output, so re-running is cheap. One failed brief doesn't stop the others.
 * The Remotion bundle is made once per run, after every brief's media is in public/.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { assertBrief, briefPaths, markError, markStep, parseArgs, readStatus } from "./brief";
import { paths } from "./config";
import { validate } from "./steps/01-validate";
import { prepareImages } from "./steps/02-prepare-images";
import { tts } from "./steps/03-tts";
import { transcribeBrief } from "./steps/04-transcribe";
import { prepareRender, render } from "./steps/05-render";
import { uploadKit } from "./steps/06-upload-kit";

export const STEPS = ["01-validate", "02-prepare-images", "03-tts", "04-transcribe", "05-render", "06-upload-kit"] as const;
type Step = (typeof STEPS)[number];

function forced(step: Step, opts: { force: boolean; from?: Step }) {
  return opts.force || (opts.from !== undefined && STEPS.indexOf(step) >= STEPS.indexOf(opts.from));
}

async function prep(id: string, opts: { force: boolean; from?: Step }) {
  console.log(`\n== ${id}`);
  const v = validate(id);
  if (v.errors.length) throw new Error(`01-validate: ${v.errors.length} error(s):\n${v.errors.map((e) => `  ✗ ${e}`).join("\n")}`);
  if (readStatus(id).status === "draft") markStep(id, "01-validate", "scripted");
  else markStep(id, "01-validate");
  await prepareImages(id, { force: forced("02-prepare-images", opts) });
  await tts(id, { force: forced("03-tts", opts) });
  await transcribeBrief(id, { force: forced("04-transcribe", opts) });
  prepareRender(id);
}

export async function build(ids: string[], opts: { force: boolean; from?: Step; open: boolean }) {
  const ok: string[] = [];
  const failed: { id: string; error: string }[] = [];
  const ready: string[] = [];

  for (const id of ids) {
    try {
      await prep(id, opts);
      ready.push(id);
    } catch (e) {
      const msg = (e as Error).message;
      markError(id, msg.split("\n")[0]);
      failed.push({ id, error: msg });
      console.error(`FAIL ${id}: ${msg}`);
    }
  }
  for (const id of ready) {
    try {
      console.log(`\n== render ${id}`);
      await render(id, { force: forced("05-render", opts) });
      uploadKit(id);
      ok.push(id);
    } catch (e) {
      const msg = (e as Error).message;
      markError(id, msg.split("\n")[0]);
      failed.push({ id, error: msg });
      console.error(`FAIL ${id}: ${msg}`);
    }
  }

  console.log("\n== summary");
  for (const id of ok) {
    const meta = JSON.parse(fs.readFileSync(path.join(briefPaths(id).build, "render.json"), "utf8"));
    console.log(`✓ ${id}  ${meta.durationSec.toFixed(1)}s  ${path.join(briefPaths(id).build, "final.mp4")}`);
  }
  for (const f of failed) console.log(`✗ ${f.id}  ${f.error.split("\n")[0]}`);

  if (opts.open && ok.length && process.platform === "win32") {
    const dir = ok.length === 1 ? briefPaths(ok[0]).build : paths.briefs;
    spawn("explorer.exe", [dir], { detached: true, stdio: "ignore" }).unref();
  }
  return { ok, failed };
}

if (require.main === module) {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  const from = flags.from as Step | undefined;
  if (from && !STEPS.includes(from)) {
    console.error(`--from must be one of ${STEPS.join(", ")}`);
    process.exit(1);
  }
  let ids: string[];
  try {
    if (flags["all-ready"]) {
      ids = fs.existsSync(paths.briefs)
        ? fs.readdirSync(paths.briefs).filter((d) => fs.existsSync(paths.brief(d).script) && readStatus(d).status === "scripted")
        : [];
      if (!ids.length) {
        console.log("No briefs with status \"scripted\".");
        process.exit(0);
      }
    } else {
      if (!rest.length) throw new Error("Usage: npm run build -- <brief-id> [...] | --all-ready [--force] [--from=<step>] [--no-open]");
      ids = rest.map((r) => assertBrief(r));
    }
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
  build(ids, { force: flags.force === "true", from, open: flags["no-open"] !== "true" })
    .then(({ failed }) => process.exit(failed.length ? 1 : 0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
