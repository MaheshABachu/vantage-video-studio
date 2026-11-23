/**
 * Preview a brief in Remotion Studio (composition "ShortVideo").
 *   npm run studio:brief -- <brief-id>
 * Works before voice exists (silent preview with estimated timings); after 03/04 it plays the real
 * voice and captions.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { assertBrief, briefPaths, writeJson } from "./brief";
import { paths } from "./config";
import { buildProps, syncPublic } from "./props";
import { prepareImages } from "./steps/02-prepare-images";

(async () => {
  const id = assertBrief(process.argv[2]);
  await prepareImages(id);
  syncPublic(id);
  const props = buildProps(id, { allowMissingAudio: true });
  const file = path.join(briefPaths(id).build, "props.json");
  writeJson(file, props);
  console.log(props.audio ? "voice + captions found" : "no voice yet — silent preview with estimated timings");
  const child = spawn("npx", ["remotion", "studio", "src/index.ts", `--props=${file}`], { cwd: paths.root, stdio: "inherit", shell: true });
  child.on("exit", (code) => process.exit(code ?? 0));
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
