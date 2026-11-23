/**
 * Step 02 — images. Copies every capture the script uses into build/images/, baking in any fallback
 * redaction boxes from plan.json (`captures[].redact`, image px) as a heavy blur + fill, so the pixels
 * underneath are gone from the file itself (not just hidden at render time).
 *
 *   npx tsx pipeline/steps/02-prepare-images.ts <brief-id> [--force]
 *
 * All captures are already a consistent size (viewport × deviceScaleFactor 2), so no resizing is needed.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { assertBrief, briefPaths, markError, markStep, parseArgs, readJson } from "../brief";
import { BriefPlan, VideoScript } from "../types";

type Box = { x: number; y: number; w: number; h: number };

async function redact(src: string, dest: string, boxes: Box[]) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const dataUrl = `data:image/png;base64,${fs.readFileSync(src).toString("base64")}`;
    const out: string = await page.evaluate(
      async ({ dataUrl, boxes }) => {
        const img = new Image();
        img.src = dataUrl;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        for (const b of boxes) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(b.x, b.y, b.w, b.h);
          ctx.clip();
          ctx.filter = "blur(40px)";
          ctx.drawImage(img, 0, 0);
          ctx.filter = "none";
          // Blur alone can leave short text guessable; cover with the average edge colour too.
          ctx.globalAlpha = 0.85;
          const px = ctx.getImageData(Math.max(0, b.x - 2), Math.max(0, b.y - 2), 1, 1).data;
          ctx.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.restore();
        }
        return c.toDataURL("image/png");
      },
      { dataUrl, boxes },
    );
    fs.writeFileSync(dest, Buffer.from(out.split(",")[1], "base64"));
  } finally {
    await browser.close();
  }
}

export async function prepareImages(briefId: string, opts: { force?: boolean } = {}) {
  const p = briefPaths(briefId);
  const plan = readJson(p.plan, BriefPlan);
  const script = readJson(p.script, VideoScript);
  const outDir = path.join(p.build, "images");
  fs.mkdirSync(outDir, { recursive: true });

  const used = [...new Set(script.scenes.flatMap((s) => (s.type === "captureFocus" ? [s.captureId] : [])))];
  for (const id of used) {
    const src = path.join(p.captures, `${id}.png`);
    const dest = path.join(outDir, `${id}.png`);
    if (!fs.existsSync(src)) throw new Error(`captures/${id}.png missing — run capture.ts`);
    if (!opts.force && fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs) {
      console.log(`skip  ${id}`);
      continue;
    }
    const boxes = plan.captures.find((c) => c.id === id)?.redact ?? [];
    if (boxes.length) {
      await redact(src, dest, boxes);
      console.log(`redacted ${boxes.length} box(es) → build/images/${id}.png`);
    } else {
      fs.copyFileSync(src, dest);
      console.log(`copied → build/images/${id}.png`);
    }
  }
  markStep(briefId, "02-prepare-images");
}

if (require.main === module) {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  const id = rest[0];
  prepareImages(assertBrief(id), { force: flags.force === "true" }).catch((e) => {
    console.error(e.message);
    if (id) markError(id, `02-prepare-images: ${e.message}`);
    process.exit(1);
  });
}
