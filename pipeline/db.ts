/**
 * Read-only query helper for Vantage's Supabase Postgres.
 *
 * Safety layers (outermost first):
 *  1. Postgres: connects as `video_readonly` (setup/01-readonly-role.sql): SELECT on 8 non-personal
 *     tables only, sessions forced read-only. This is the real guarantee.
 *  2. Here: every query runs inside BEGIN READ ONLY … ROLLBACK.
 *  3. Here: validateSelect() rejects anything that isn't a single SELECT/WITH statement, or that
 *     references a table outside ALLOWED_TABLES.
 *
 * Every result carries the exact query text + params + timestamp for Fact provenance.
 *
 * CLI:
 *   npx tsx pipeline/db.ts --list
 *   npx tsx pipeline/db.ts --named top_questions --company=Google --window=30days --limit=10
 *   npx tsx pipeline/db.ts "SELECT count(*) FROM lc_companies"
 *   npx tsx pipeline/db.ts --check        (verifies personal tables are unreachable)
 */
import { Client } from "pg";
import { requireEnv } from "./config";

export const ALLOWED_TABLES = [
  "lc_companies",
  "lc_questions",
  "lc_topics",
  "lc_question_topics",
  "lc_company_questions",
  "job_postings",
  "internship_postings",
  "company_domains",
] as const;

/** Never selectable, even if a grant were added by mistake. */
const PERSONAL_TABLES = [
  "profiles",
  "subscriptions",
  "user_companies",
  "leetcode_account",
  "leetcode_problems",
  "leetcode_solves",
  "alert_preferences",
  "alert_companies",
  "alert_deliveries",
  "alert_runs",
  "focus_sessions",
  "users",
];

const FORBIDDEN_KEYWORDS =
  /\b(insert|update|delete|merge|upsert|drop|alter|create|grant|revoke|truncate|copy|call|do|execute|prepare|vacuum|analyze|cluster|reindex|refresh|lock|listen|notify|set|reset|begin|commit|rollback|savepoint|comment|security|pg_sleep|pg_read_file|pg_ls_dir|lo_import|lo_export|dblink)\b/i;

export class QueryRejected extends Error {}

/** Only these functions may be called (blocks SECURITY DEFINER RPCs like alert_recipients()). */
const ALLOWED_FUNCTIONS = new Set([
  "count", "sum", "avg", "min", "max", "round", "ceil", "floor", "abs", "greatest", "least", "coalesce", "nullif",
  "lower", "upper", "trim", "length", "concat", "split_part", "replace", "left", "right", "substring", "position",
  "array_agg", "string_agg", "array_length", "array_position", "cardinality", "unnest", "jsonb_agg", "jsonb_build_object",
  "row_number", "rank", "dense_rank", "percent_rank", "ntile", "lag", "lead", "percentile_cont", "percentile_disc", "mode",
  "now", "current_date", "date_trunc", "date_part", "extract", "to_char", "age", "make_interval",
  "bool_or", "bool_and", "every", "generate_series", "stddev", "variance", "width_bucket",
]);
/** SQL keywords that are followed by "(" but aren't function calls. */
const PAREN_KEYWORDS = new Set([
  "in", "exists", "any", "all", "some", "over", "filter", "as", "values", "array", "and", "or", "not", "on", "using",
  "from", "join", "where", "select", "lateral", "within", "group", "partition", "materialized", "cast", "interval",
  "then", "else", "when", "case", "by", "is", "between", "like", "ilike", "distinct", "having", "union", "intersect", "except",
]);

function stripCommentsAndStrings(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/'(?:[^']|'')*'/g, "''")
    .replace(/"([a-z_][a-z0-9_]*)"/gi, "$1");
}

/** Throws QueryRejected unless `sql` is a single read-only SELECT over allowed tables. */
export function validateSelect(sql: string): void {
  const s = stripCommentsAndStrings(sql).trim().replace(/;\s*$/, "");
  if (s.includes(";")) throw new QueryRejected("Only a single statement is allowed.");
  if (!/^(select|with)\b/i.test(s)) throw new QueryRejected("Only SELECT (or WITH … SELECT) is allowed.");
  const kw = s.match(FORBIDDEN_KEYWORDS);
  if (kw) throw new QueryRejected(`Keyword not allowed: ${kw[0]}`);
  if (/\b(auth|storage|vault|extensions|supabase_\w+|pg_catalog|information_schema)\s*\./i.test(s)) {
    throw new QueryRejected("Only the public schema is allowed.");
  }

  const cteNames = new Set(
    [...s.matchAll(/(?:with|,)\s*(?:recursive\s+)?([a-z_][a-z0-9_]*)\s*(?:\([^)]*\))?\s+as\s*(?:not\s+)?(?:materialized\s*)?\(/gi)].map((m) =>
      m[1].toLowerCase(),
    ),
  );
  const referenced = [...s.matchAll(/\b(?:from|join)\s+(?:public\.)?([a-z_][a-z0-9_]*)/gi)].map((m) => m[1].toLowerCase());
  for (const t of referenced) {
    if (PERSONAL_TABLES.includes(t)) throw new QueryRejected(`Personal table not allowed: ${t}`);
    if (cteNames.has(t) || ["lateral", "unnest", "generate_series", "jsonb_array_elements", "jsonb_each"].includes(t)) continue;
    if (!(ALLOWED_TABLES as readonly string[]).includes(t)) throw new QueryRejected(`Table not in allowlist: ${t}`);
  }
  for (const m of s.matchAll(/\b([a-z_][a-z0-9_]*)\s*\(/gi)) {
    const fn = m[1].toLowerCase();
    if (PAREN_KEYWORDS.has(fn) || cteNames.has(fn)) continue;
    if (!ALLOWED_FUNCTIONS.has(fn)) throw new QueryRejected(`Function not allowed: ${fn}()`);
  }
  for (const p of PERSONAL_TABLES) {
    if (new RegExp(`\\b${p}\\b`, "i").test(s)) throw new QueryRejected(`Personal table not allowed: ${p}`);
  }
}

/* ---------------------------------------------------------------------------
 * Named queries. Params are positional ($1…) and listed in order.
 * These mirror how the Vantage UI computes what it shows (see content/data-model.md).
 * ------------------------------------------------------------------------- */

type ParamSpec = { name: string; default?: string | number; doc: string };
type Named = { description: string; params: ParamSpec[]; sql: string; /** Query reads {{postings}}; pick table with --kind=internships|jobs (default internships). */ postings?: true };

const WINDOW = { name: "window", default: "all_time", doc: "30days | 3months | 6months | 6months_plus | all_time" };
const COMPANY = { name: "company", doc: "Company name as in lc_companies.name (case-insensitive)" };

export const NAMED_QUERIES: Record<string, Named> = {
  company_question_count: {
    description: "Header count on a company's view: 'N questions in this window' (+ total across all windows).",
    params: [COMPANY, WINDOW],
    sql: `SELECT c.name AS company,
       count(DISTINCT cq.question_id) FILTER (WHERE cq.time_window = $2) AS questions_in_window,
       count(DISTINCT cq.question_id) AS questions_all_windows,
       count(DISTINCT cq.question_id) FILTER (WHERE cq.time_window = '30days') AS asked_last_30_days
FROM lc_companies c
JOIN lc_company_questions cq ON cq.company_id = c.id
WHERE c.name_lower = lower($1)
GROUP BY c.name`,
  },

  top_questions: {
    description: "A company's questions ranked by frequency in a time window (exactly what the All questions list shows, sorted by Frequency).",
    params: [COMPANY, WINDOW, { name: "limit", default: 10, doc: "rows" }, { name: "free_only", default: "false", doc: "true = hide LeetCode Premium-only" }],
    sql: `SELECT row_number() OVER (ORDER BY cq.frequency_score DESC, q.title) AS rank,
       q.title, q.slug, q.difficulty,
       round(cq.frequency_score::numeric, 1) AS frequency,
       coalesce(q.is_premium, false) AS is_premium,
       coalesce((SELECT array_agg(t.name ORDER BY t.name)
                 FROM lc_question_topics qt JOIN lc_topics t ON t.id = qt.topic_id
                 WHERE qt.question_id = q.id), '{}') AS topics
FROM lc_companies c
JOIN lc_company_questions cq ON cq.company_id = c.id
JOIN lc_questions q ON q.id = cq.question_id
WHERE c.name_lower = lower($1) AND cq.time_window = $2
  AND (NOT $4::boolean OR coalesce(q.is_premium, false) = false)
ORDER BY cq.frequency_score DESC, q.title
LIMIT $3`,
  },

  difficulty_mix: {
    description: "Easy/Medium/Hard counts and % for a company in a window.",
    params: [COMPANY, WINDOW],
    sql: `SELECT q.difficulty,
       count(*) AS questions,
       round(100.0 * count(*) / sum(count(*)) OVER (), 1) AS pct
FROM lc_companies c
JOIN lc_company_questions cq ON cq.company_id = c.id
JOIN lc_questions q ON q.id = cq.question_id
WHERE c.name_lower = lower($1) AND cq.time_window = $2 AND q.difficulty IS NOT NULL
GROUP BY q.difficulty
ORDER BY array_position(ARRAY['easy','medium','hard'], q.difficulty)`,
  },

  top_topics: {
    description: "A company's Topic Chart scores (same formula as the UI: Σ frequency/100 × difficulty weight 1/2/3, top topic = 100) plus question counts.",
    params: [COMPANY, WINDOW, { name: "limit", default: 8, doc: "rows" }],
    sql: `WITH raw AS (
  SELECT t.name AS topic,
         sum(cq.frequency_score / 100.0 * CASE q.difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 WHEN 'hard' THEN 3 ELSE 1 END) AS raw_score,
         count(DISTINCT q.id) AS questions
  FROM lc_companies c
  JOIN lc_company_questions cq ON cq.company_id = c.id
  JOIN lc_questions q ON q.id = cq.question_id
  JOIN lc_question_topics qt ON qt.question_id = q.id
  JOIN lc_topics t ON t.id = qt.topic_id
  WHERE c.name_lower = lower($1) AND cq.time_window = $2
  GROUP BY t.name
)
SELECT topic, round((100 * raw_score / max(raw_score) OVER ())::numeric, 0) AS score, questions
FROM raw
ORDER BY raw_score DESC
LIMIT $3`,
  },

  trending_questions: {
    description: "'Asked the most this month': questions asked by the most companies in the last 30 days (same as trending_questions()).",
    params: [{ name: "limit", default: 10, doc: "rows" }],
    sql: `SELECT row_number() OVER (ORDER BY count(DISTINCT cq.company_id) DESC, q.title) AS rank,
       q.title, q.slug, q.difficulty,
       count(DISTINCT cq.company_id) AS company_count,
       (array_agg(c.name ORDER BY cq.frequency_score DESC))[1:3] AS top_companies
FROM lc_company_questions cq
JOIN lc_questions q ON q.id = cq.question_id
JOIN lc_companies c ON c.id = cq.company_id
WHERE cq.time_window = '30days'
GROUP BY q.id, q.title, q.slug, q.difficulty
ORDER BY company_count DESC, q.title
LIMIT $1`,
  },

  hardest_companies: {
    description: "Companies with the highest share of Hard questions in a window (min question count to avoid tiny samples).",
    params: [WINDOW, { name: "min_questions", default: 50, doc: "minimum questions in window" }, { name: "limit", default: 10, doc: "rows" }],
    sql: `SELECT c.name AS company,
       count(*) AS questions,
       count(*) FILTER (WHERE q.difficulty = 'hard') AS hard,
       round(100.0 * count(*) FILTER (WHERE q.difficulty = 'hard') / count(*), 1) AS hard_pct
FROM lc_companies c
JOIN lc_company_questions cq ON cq.company_id = c.id
JOIN lc_questions q ON q.id = cq.question_id
WHERE cq.time_window = $1
GROUP BY c.name
HAVING count(*) >= $2
ORDER BY hard_pct DESC, questions DESC
LIMIT $3`,
  },

  companies_by_topic: {
    description: "Which companies lean hardest on a topic: share of their questions in a window tagged with it.",
    params: [{ name: "topic", doc: "lc_topics.name, e.g. 'Dynamic Programming'" }, WINDOW, { name: "min_questions", default: 50, doc: "minimum questions" }, { name: "limit", default: 10, doc: "rows" }],
    sql: `SELECT c.name AS company,
       count(DISTINCT q.id) AS questions,
       count(DISTINCT q.id) FILTER (WHERE t.name ILIKE $1) AS topic_questions,
       round(100.0 * count(DISTINCT q.id) FILTER (WHERE t.name ILIKE $1) / count(DISTINCT q.id), 1) AS topic_pct
FROM lc_companies c
JOIN lc_company_questions cq ON cq.company_id = c.id
JOIN lc_questions q ON q.id = cq.question_id
LEFT JOIN lc_question_topics qt ON qt.question_id = q.id
LEFT JOIN lc_topics t ON t.id = qt.topic_id
WHERE cq.time_window = $2
GROUP BY c.name
HAVING count(DISTINCT q.id) >= $3
ORDER BY topic_pct DESC, questions DESC
LIMIT $4`,
  },

  frequency_movers: {
    description: "Questions whose 30-day frequency at a company is far above their all-time frequency (rising right now).",
    params: [COMPANY, { name: "limit", default: 10, doc: "rows" }],
    sql: `SELECT q.title, q.difficulty,
       round(r.frequency_score::numeric, 1) AS freq_30d,
       round(coalesce(a.frequency_score, 0)::numeric, 1) AS freq_all_time,
       round((r.frequency_score - coalesce(a.frequency_score, 0))::numeric, 1) AS delta
FROM lc_companies c
JOIN lc_company_questions r ON r.company_id = c.id AND r.time_window = '30days'
JOIN lc_questions q ON q.id = r.question_id
LEFT JOIN lc_company_questions a ON a.company_id = c.id AND a.question_id = r.question_id AND a.time_window = 'all_time'
WHERE c.name_lower = lower($1)
ORDER BY delta DESC, q.title
LIMIT $2`,
  },

  posting_summary: {
    description: "Header stats on the Jobs / Internships tab: open roles, new this week (date_posted within 7 days), companies.",
    postings: true,
    params: [],
    sql: `SELECT count(*) AS open_roles,
       count(*) FILTER (WHERE date_posted >= (now() AT TIME ZONE 'America/Chicago')::date - 7) AS new_this_week,
       count(DISTINCT company) AS companies
FROM {{postings}}
WHERE is_active`,
  },

  top_hiring_companies: {
    description: "Companies with the most open postings posted in the last N days.",
    postings: true,
    params: [{ name: "days", default: 7, doc: "lookback days" }, { name: "limit", default: 10, doc: "rows" }],
    sql: `SELECT company, count(*) AS new_postings
FROM {{postings}}
WHERE is_active AND date_posted >= (now() AT TIME ZONE 'America/Chicago')::date - $1::int
GROUP BY company
ORDER BY new_postings DESC, company
LIMIT $2`,
  },

  posting_breakdown: {
    description: "Active postings by work model and visa flags (remote/hybrid/on-site, no-sponsorship, US-citizenship-only, FAANG+).",
    postings: true,
    params: [],
    sql: `SELECT count(*) AS active,
       count(*) FILTER (WHERE work_model ILIKE 'remote%') AS remote,
       count(*) FILTER (WHERE work_model ILIKE 'hybrid%') AS hybrid,
       count(*) FILTER (WHERE work_model ILIKE 'on%site%') AS on_site,
       count(*) FILTER (WHERE no_sponsorship) AS no_sponsorship,
       count(*) FILTER (WHERE requires_us_citizenship) AS us_citizenship_required,
       count(*) FILTER (WHERE is_faang) AS faang_plus
FROM {{postings}}
WHERE is_active`,
  },
};

/** `kind` is not a SQL value but a table choice; resolve it safely to one of two literals. */
function resolveTemplate(sql: string, params: Record<string, unknown>): string {
  if (!sql.includes("{{postings}}")) return sql;
  const kind = String(params.kind ?? "internships");
  if (kind !== "internships" && kind !== "jobs") throw new QueryRejected(`kind must be internships or jobs, got ${kind}`);
  return sql.replaceAll("{{postings}}", kind === "jobs" ? "job_postings" : "internship_postings");
}

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  /** Exact SQL text sent to Postgres. */
  query: string;
  params: unknown[];
  /** Human-readable query with params inlined — use this as Fact.source.query. */
  provenance: string;
  ranAt: string;
  named?: string;
}

function inline(sql: string, params: unknown[]): string {
  return sql.replace(/\$(\d+)/g, (_, i) => {
    const v = params[Number(i) - 1];
    return typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
  });
}

async function withClient<T>(fn: (c: Client) => Promise<T>): Promise<T> {
  const { SUPABASE_READONLY_DB_URL } = requireEnv("SUPABASE_READONLY_DB_URL");
  const client = new Client({
    connectionString: SUPABASE_READONLY_DB_URL,
    ssl: { rejectUnauthorized: false },
    statement_timeout: 15_000,
    application_name: "vantage-video-studio",
  });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function execReadOnly(sql: string, params: unknown[]) {
  return withClient(async (c) => {
    await c.query("BEGIN READ ONLY");
    try {
      return await c.query(sql, params);
    } finally {
      await c.query("ROLLBACK");
    }
  });
}

/** Run raw SELECT text. */
export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
  validateSelect(sql);
  const ranAt = new Date().toISOString();
  const res = await execReadOnly(sql, params);
  return { rows: res.rows as T[], query: sql, params, provenance: inline(sql, params), ranAt };
}

/** Run a named query with params by name; missing params fall back to defaults. */
export async function named<T = Record<string, unknown>>(name: string, params: Record<string, unknown> = {}): Promise<QueryResult<T>> {
  const q = NAMED_QUERIES[name];
  if (!q) throw new QueryRejected(`Unknown named query: ${name}. Known: ${Object.keys(NAMED_QUERIES).join(", ")}`);
  const sql = q.postings ? resolveTemplate(q.sql, params) : q.sql;
  const values = q.params.map((p) => {
    const v = params[p.name] ?? p.default;
    if (v === undefined) throw new QueryRejected(`Missing param --${p.name} (${p.doc})`);
    return typeof p.default === "number" ? Number(v) : v;
  });
  const r = await query<T>(sql, values);
  return { ...r, named: name };
}

/** Proves the role can't read personal tables and can't write. Each probe must FAIL. */
export async function checkIsolation(): Promise<{ probe: string; ok: boolean; detail: string }[]> {
  const probes = [
    "SELECT 1 FROM public.profiles LIMIT 1",
    "SELECT 1 FROM public.subscriptions LIMIT 1",
    "SELECT 1 FROM public.alert_preferences LIMIT 1",
    "SELECT 1 FROM public.leetcode_solves LIMIT 1",
    "SELECT 1 FROM auth.users LIMIT 1",
    "SELECT * FROM public.alert_recipients()",
    "CREATE TEMP TABLE x (a int)",
    "UPDATE public.lc_topics SET name = name WHERE false",
  ];
  return withClient(async (c) => {
    const out: { probe: string; ok: boolean; detail: string }[] = [];
    for (const probe of probes) {
      try {
        await c.query(probe);
        out.push({ probe, ok: false, detail: "SUCCEEDED — this should be blocked!" });
      } catch (e) {
        out.push({ probe, ok: true, detail: (e as Error).message.slice(0, 80) });
      }
    }
    const who = await c.query("SELECT current_user, current_setting('default_transaction_read_only') AS ro");
    out.push({ probe: "role", ok: who.rows[0].current_user === "video_readonly" && who.rows[0].ro === "on", detail: JSON.stringify(who.rows[0]) });
    return out;
  });
}

/* ------------------------------------------------------------------------- CLI */

function parseArgs(argv: string[]) {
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
  (async () => {
    const { flags, rest } = parseArgs(process.argv.slice(2));
    if (flags.list) {
      for (const [n, q] of Object.entries(NAMED_QUERIES)) {
        console.log(`\n${n} — ${q.description}`);
        if (q.postings) console.log("   --kind=internships  internships | jobs");
        for (const p of q.params) console.log(`   --${p.name}${p.default !== undefined ? `=${p.default}` : ""}  ${p.doc}`);
      }
      return;
    }
    if (flags.check) {
      const res = await checkIsolation();
      console.table(res);
      if (res.some((r) => !r.ok)) process.exit(1);
      console.log("Isolation OK: personal tables, auth schema, writes and DDL are all blocked.");
      return;
    }
    const { named: n, ...params } = flags;
    const result = n ? await named(n, params) : await query(rest.join(" "));
    console.log(JSON.stringify({ named: result.named, ranAt: result.ranAt, provenance: result.provenance, rowCount: result.rows.length, rows: result.rows }, null, 2));
  })().catch((e) => {
    console.error(e instanceof QueryRejected ? `REJECTED: ${e.message}` : e.message);
    process.exit(1);
  });
}
