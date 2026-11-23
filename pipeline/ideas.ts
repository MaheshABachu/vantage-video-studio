/**
 * Idea backlog (ideas/backlog.json) + live "what's interesting right now" signals from the DB.
 *
 *   npx tsx pipeline/ideas.ts signals            → out/idea-signals.json (+ a readable summary)
 *   npx tsx pipeline/ideas.ts add <file.json>    → append proposed ideas ([{ title, hook, pillar, dataSketch, viewsSketch }])
 *   npx tsx pipeline/ideas.ts list [--status=proposed|approved|rejected|used]
 *   npx tsx pipeline/ideas.ts set <n|id> <approved|rejected|proposed>   (n = number from `list`)
 *   npx tsx pipeline/ideas.ts edit <n|id> --title=... --hook=...
 *   npx tsx pipeline/ideas.ts use <n|id> <brief-id>    (marks used, links the brief)
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { parseArgs, slugify, writeJson } from "./brief";
import { paths } from "./config";
import { named } from "./db";
import { Backlog, type Idea } from "./types";

const FEATURED = ["Google", "Amazon", "Meta", "Microsoft", "Apple", "Netflix", "Nvidia", "Uber", "Airbnb", "Stripe", "LinkedIn", "Bloomberg", "TikTok", "Salesforce", "Databricks", "OpenAI"];

export function readBacklog(): Backlog {
  if (!fs.existsSync(paths.backlog)) return { ideas: [] };
  return Backlog.parse(JSON.parse(fs.readFileSync(paths.backlog, "utf8")));
}
export function writeBacklog(b: Backlog) {
  writeJson(paths.backlog, b);
}

/** Idea by 1-based list number or id. */
export function findIdea(b: Backlog, ref: string): Idea {
  const byNum = /^\d+$/.test(ref) ? b.ideas[Number(ref) - 1] : undefined;
  const idea = byNum ?? b.ideas.find((i) => i.id === ref);
  if (!idea) throw new Error(`No idea "${ref}". Run: npx tsx pipeline/ideas.ts list`);
  return idea;
}

const NewIdea = z.object({ title: z.string().min(1), hook: z.string().min(1), pillar: z.string().min(1), dataSketch: z.string().min(1), viewsSketch: z.string().min(1) });

/** Runs a fixed set of named queries that surface what's notable right now. */
export async function signals() {
  const out: Record<string, unknown> = { ranAt: new Date().toISOString() };
  const run = async (key: string, name: string, params: Record<string, unknown> = {}) => {
    try {
      out[key] = (await named(name, params)).rows;
    } catch (e) {
      out[key] = { error: (e as Error).message };
    }
  };
  await run("trending_30d", "trending_questions", { limit: 10 });
  await run("internships_summary", "posting_summary", { kind: "internships" });
  await run("jobs_summary", "posting_summary", { kind: "jobs" });
  await run("internships_top_hiring_7d", "top_hiring_companies", { kind: "internships", days: 7, limit: 10 });
  await run("jobs_top_hiring_7d", "top_hiring_companies", { kind: "jobs", days: 7, limit: 10 });
  await run("internships_breakdown", "posting_breakdown", { kind: "internships" });
  await run("hardest_companies_30d", "hardest_companies", { window: "30days", min_questions: 40, limit: 8 });
  await run("hardest_companies_all_time", "hardest_companies", { window: "all_time", min_questions: 200, limit: 8 });
  await run("dp_heavy_companies", "companies_by_topic", { topic: "Dynamic Programming", window: "all_time", min_questions: 200, limit: 8 });
  await run("graph_heavy_companies", "companies_by_topic", { topic: "Graph Theory", window: "all_time", min_questions: 200, limit: 8 });
  const movers: Record<string, unknown> = {};
  for (const c of FEATURED) {
    try {
      movers[c] = (await named("frequency_movers", { company: c, limit: 3 })).rows;
    } catch (e) {
      movers[c] = { error: (e as Error).message };
    }
  }
  out.movers_by_company = movers;
  const file = path.join(paths.root, "out", "idea-signals.json");
  writeJson(file, out);
  return { file, out };
}

if (require.main === module) {
  const [cmd, ...argv] = process.argv.slice(2);
  const { flags, rest } = parseArgs(argv);
  (async () => {
    const b = readBacklog();
    switch (cmd) {
      case "signals": {
        const { file } = await signals();
        console.log(`signals → ${path.relative(paths.root, file)}`);
        return;
      }
      case "add": {
        const raw = JSON.parse(fs.readFileSync(rest[0], "utf8"));
        const items = z.array(NewIdea).parse(Array.isArray(raw) ? raw : raw.ideas);
        const now = new Date().toISOString();
        const taken = new Set(b.ideas.map((i) => i.id));
        for (const it of items) {
          let id = slugify(it.title, 40);
          for (let n = 2; taken.has(id); n++) id = `${slugify(it.title, 40)}-${n}`;
          taken.add(id);
          b.ideas.push({ id, ...it, status: "proposed", createdAt: now });
        }
        writeBacklog(b);
        console.log(`added ${items.length} idea(s)`);
        return;
      }
      case "list": {
        b.ideas.forEach((i, n) => {
          if (flags.status && i.status !== flags.status) return;
          console.log(`${String(n + 1).padStart(3)}. [${i.status}] ${i.title}  (${i.pillar})${i.briefId ? `  → ${i.briefId}` : ""}\n     hook: ${i.hook}`);
        });
        if (!b.ideas.length) console.log("(backlog empty)");
        return;
      }
      case "set": {
        const idea = findIdea(b, rest[0]);
        const st = z.enum(["approved", "rejected", "proposed"]).parse(rest[1]);
        idea.status = st;
        writeBacklog(b);
        console.log(`${idea.id}: ${st}`);
        return;
      }
      case "edit": {
        const idea = findIdea(b, rest[0]);
        for (const k of ["title", "hook", "pillar", "dataSketch", "viewsSketch"] as const) if (flags[k]) idea[k] = flags[k];
        writeBacklog(b);
        console.log(`${idea.id}: updated`);
        return;
      }
      case "use": {
        const idea = findIdea(b, rest[0]);
        idea.status = "used";
        idea.briefId = rest[1];
        writeBacklog(b);
        console.log(`${idea.id}: used → ${rest[1]}`);
        return;
      }
      default:
        throw new Error("Usage: ideas.ts signals | add <file> | list [--status=] | set <n|id> <status> | edit <n|id> --field=... | use <n|id> <brief-id>");
    }
  })().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
