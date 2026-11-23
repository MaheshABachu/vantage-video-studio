/**
 * Brief folders: create them, read/write their JSON files, track status.
 *
 * CLI:
 *   npx tsx pipeline/brief.ts new "<idea>" [--slug=google-top-questions]   → prints the brief id
 *   npx tsx pipeline/brief.ts status <brief-id>
 *   npx tsx pipeline/brief.ts list
 */
import fs from "node:fs";
import path from "node:path";
import type { z } from "zod";
import { paths } from "./config";
import { BriefStatus } from "./types";

export function briefPaths(briefId: string) {
  const p = paths.brief(briefId);
  return { ...p, queries: path.join(p.dir, "queries.json") };
}

export function assertBrief(briefId: string | undefined): string {
  if (!briefId) throw new Error("Missing <brief-id>. Run `npx tsx pipeline/brief.ts list` to see briefs.");
  if (!fs.existsSync(paths.brief(briefId).dir)) throw new Error(`No brief folder: briefs/${briefId}`);
  return briefId;
}

export function readJson<S extends z.ZodTypeAny>(file: string, schema: S): z.infer<S> {
  if (!fs.existsSync(file)) throw new Error(`Missing ${path.relative(paths.root, file)}`);
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
    throw new Error(`${path.relative(paths.root, file)} is invalid:\n${issues}`);
  }
  return parsed.data;
}

export function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

export function readStatus(briefId: string): BriefStatus {
  const file = paths.brief(briefId).status;
  if (!fs.existsSync(file)) return { status: "draft", updatedAt: new Date().toISOString(), steps: {} };
  return readJson(file, BriefStatus);
}

/** Records a finished step (and optionally a new status); clears any previous error. */
export function markStep(briefId: string, step: string, status?: BriefStatus["status"]) {
  const s = readStatus(briefId);
  const now = new Date().toISOString();
  s.steps[step] = { doneAt: now };
  if (status) s.status = status;
  s.updatedAt = now;
  delete s.error;
  writeJson(paths.brief(briefId).status, s);
}

export function markError(briefId: string, error: string) {
  const s = readStatus(briefId);
  s.error = error;
  s.updatedAt = new Date().toISOString();
  writeJson(paths.brief(briefId).status, s);
}

/** Drops a step from status (used when an input it depends on is regenerated). */
export function clearStep(briefId: string, step: string) {
  const s = readStatus(briefId);
  if (!(step in s.steps)) return;
  delete s.steps[step];
  s.updatedAt = new Date().toISOString();
  writeJson(paths.brief(briefId).status, s);
}

export function slugify(text: string, max = 48): string {
  const slug = text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.slice(0, max).replace(/-+$/g, "") || "video";
}

function localDate(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function createBrief(idea: string, slug?: string): string {
  const base = `${localDate()}-${slugify(slug ?? idea)}`;
  let id = base;
  for (let n = 2; fs.existsSync(paths.brief(id).dir); n++) id = `${base}-${n}`;
  const p = paths.brief(id);
  fs.mkdirSync(p.captures, { recursive: true });
  fs.writeFileSync(
    p.briefMd,
    `# ${id}\n\n## Idea\n\n${idea.trim()}\n\n## Notes\n\n<!-- angle, audience, which facts matter, cross-check notes -->\n`,
  );
  writeJson(p.status, { status: "draft", updatedAt: new Date().toISOString(), steps: {} } satisfies BriefStatus);
  return id;
}

/** `--key=value` / `--flag` parser shared by the pipeline CLIs. */
export function parseArgs(argv: string[]) {
  const flags: Record<string, string> = {};
  const rest: string[] = [];
  for (const a of argv) {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    if (m) flags[m[1]] = m[2] ?? "true";
    else rest.push(a);
  }
  return { flags, rest };
}

if (require.main === module) {
  const [cmd, ...argv] = process.argv.slice(2);
  const { flags, rest } = parseArgs(argv);
  try {
    if (cmd === "new") {
      const idea = rest.join(" ").trim();
      if (!idea) throw new Error('Usage: brief.ts new "<idea>" [--slug=...]');
      console.log(createBrief(idea, flags.slug));
    } else if (cmd === "status") {
      console.log(JSON.stringify(readStatus(assertBrief(rest[0])), null, 2));
    } else if (cmd === "list") {
      const ids = fs.existsSync(paths.briefs)
        ? fs.readdirSync(paths.briefs).filter((d) => fs.statSync(path.join(paths.briefs, d)).isDirectory())
        : [];
      if (!ids.length) console.log("(no briefs)");
      for (const id of ids.sort()) {
        const s = readStatus(id);
        console.log(`${s.status.padEnd(9)} ${id}${s.error ? `  ERROR: ${s.error.split("\n")[0]}` : ""}`);
      }
    } else {
      throw new Error('Usage: brief.ts new "<idea>" [--slug=...] | status <brief-id> | list');
    }
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
