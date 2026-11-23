/**
 * Runs every query in a brief's plan.json through db.ts and saves the raw results, with
 * provenance, to queries.json. Facts in data.json are then picked from these results, and
 * 01-validate checks every sql fact against them.
 *
 *   npx tsx pipeline/run-queries.ts <brief-id> [--force] [--only=<query-id>]
 *
 * Resumable: queries already in queries.json are skipped unless --force (or --only names them).
 */
import fs from "node:fs";
import { z } from "zod";
import { assertBrief, briefPaths, clearStep, markStep, parseArgs, readJson, writeJson } from "./brief";
import { named, query } from "./db";
import { BriefPlan } from "./types";

export const QueryRecord = z.object({
  purpose: z.string(),
  named: z.string().optional(),
  params: z.record(z.string(), z.unknown()).optional(),
  /** Exact SQL with params inlined — copy into Fact.source.query. */
  provenance: z.string(),
  /** Copy into Fact.source.ranAt. */
  ranAt: z.string(),
  rows: z.array(z.record(z.string(), z.unknown())),
});
export type QueryRecord = z.infer<typeof QueryRecord>;

export const QueriesFile = z.object({ results: z.record(z.string(), QueryRecord) });
export type QueriesFile = z.infer<typeof QueriesFile>;

export async function runQueries(briefId: string, opts: { force?: boolean; only?: string } = {}) {
  const p = briefPaths(briefId);
  const plan = readJson(p.plan, BriefPlan);
  const existing: QueriesFile = fs.existsSync(p.queries) ? readJson(p.queries, QueriesFile) : { results: {} };

  const ids = plan.queries.map((q) => q.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) throw new Error(`plan.json: duplicate query ids: ${[...new Set(dupes)].join(", ")}`);
  if (opts.only && !ids.includes(opts.only)) throw new Error(`plan.json has no query "${opts.only}"`);

  // Results for queries no longer in the plan are dropped.
  const results: QueriesFile["results"] = Object.fromEntries(Object.entries(existing.results).filter(([id]) => ids.includes(id)));

  let ran = 0;
  for (const q of plan.queries) {
    const rerun = opts.only ? opts.only === q.id : opts.force || !results[q.id];
    if (!rerun) {
      console.log(`skip  ${q.id} (already run ${results[q.id].ranAt})`);
      continue;
    }
    if (!!q.named === !!q.sql) throw new Error(`plan.json query "${q.id}": set exactly one of "named" or "sql"`);
    const r = q.named ? await named(q.named, q.params ?? {}) : await query(q.sql!);
    results[q.id] = { purpose: q.purpose, named: q.named, params: q.params, provenance: r.provenance, ranAt: r.ranAt, rows: r.rows as Record<string, unknown>[] };
    ran++;
    console.log(`ran   ${q.id}: ${r.rows.length} row(s)`);
  }

  writeJson(p.queries, { results } satisfies QueriesFile);
  markStep(briefId, "queries");
  if (ran) clearStep(briefId, "01-validate");
  return results;
}

if (require.main === module) {
  const { flags, rest } = parseArgs(process.argv.slice(2));
  runQueries(assertBrief(rest[0]), { force: flags.force === "true", only: flags.only })
    .then((r) => console.log(`queries.json: ${Object.keys(r).length} result(s)`))
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
}
