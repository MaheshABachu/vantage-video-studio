/**
 * Turns a built brief into the committed Studio fixture for <ShortVideo>:
 *   src/compositions/fixtures/short-fixture.json  + public/fixtures/short/ (audio + images)
 *
 *   npx tsx pipeline/tools/make-fixture.ts <brief-id>
 *
 * The fixture lets the ShortVideo composition preview in Remotion Studio without any brief built.
 */
import fs from "node:fs";
import path from "node:path";
import { assertBrief, writeJson } from "../brief";
import { paths } from "../config";
import { buildProps, publicDir, syncPublic } from "../props";

const id = assertBrief(process.argv[2]);
syncPublic(id);
const props = buildProps(id);
const src = publicDir(id);
const dest = path.join(paths.root, "public", "fixtures", "short");
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });

const re = new RegExp(`^briefs/${id}/`);
const fix = (s: string) => s.replace(re, "fixtures/short/");
props.audio = props.audio ? fix(props.audio) : null;
for (const s of props.scenes) if (s.scene.type === "captureFocus") s.scene.capture.src = fix(s.scene.capture.src);
props.briefId = `fixture (${id})`;
writeJson(path.join(paths.root, "src", "compositions", "fixtures", "short-fixture.json"), props);
console.log(`fixture written from ${id}`);
