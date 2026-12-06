# Vantage data model (for videos)

Source: recruitLens `supabase/migrations/*`, `src/lib/*`, `CLAUDE.md`; read 2026-11-16.
Supabase project `recruitLens` (the Vantage app). **Read-only.** Query only through `pipeline/db.ts`
(role `video_readonly`, see `setup/01-readonly-role.sql`).

## Tables you may query (all non-personal)

| Table | Rows (approx) | What it is |
|---|---|---|
| `lc_companies` | 470 | `id`, `name`, `name_lower` (generated). Companies in the question bank. |
| `lc_questions` | 3.4k | `id`, `slug`, `title`, `difficulty` (`easy`/`medium`/`hard`), `leetcode_url`, `is_premium` (LeetCode Premium-only; null = unknown). |
| `lc_topics` | 173 | `id`, `name` (e.g. "Array", "Dynamic Programming"). |
| `lc_question_topics` | 11k | `question_id`, `topic_id` (many-to-many). |
| `lc_company_questions` | 38k | **Fact table.** `company_id`, `question_id`, `time_window`, `frequency_score` (0–100), `acceptance_rate`. One row per (company, question, window). |
| `job_postings` | 20k | New-grad postings: `company`, `title`, `location`, `category`, `work_model`, `salary`, `requires_us_citizenship`, `no_sponsorship`, `is_faang`, `advanced_degree_required`, `is_closed`, `is_active`, `date_posted` (date), `first_seen_at`, `sources` (text[]). |
| `internship_postings` | 8.6k | Same columns as `job_postings`, for internships. |
| `company_domains` | 3.7k | `name_key` → `domain` (for logos). |

## Never query (personal / per-user)

`profiles`, `subscriptions`, `user_companies`, `leetcode_account`, `leetcode_problems`, `leetcode_solves`,
`alert_preferences`, `alert_companies`, `alert_deliveries`, `alert_runs`, `focus_sessions`, anything in `auth.*`.
`db.ts` rejects them and the role has no grant on them.

## How the numbers are defined (match the UI exactly)

- **Time windows:** `30days`, `3months`, `6months`, `6months_plus`, `all_time`. UI default: `all_time`. A question can appear in several windows with different scores.
- **Frequency** (`frequency_score`, 0–100): from the public crowd-sourced dataset `liquidslr/leetcode-company-wise-problems`. The UI shows `frequency_score.toFixed(1) + "%"` with the tooltip "How often this company asks it". The top question at a company is usually 100.0%. It is a **relative score, not a probability**. Say "top by frequency" / "most frequently reported", never "asked X% of the time". Per site.md, don't name the source on screen.
- **"N questions in this window"** (company header) = distinct questions for the company in the selected window.
- **"N this month"** (featured tiles) = distinct questions for the company in `30days`.
- **Topic Chart score** = for each topic, Σ over the company's questions in the window of `frequency_score/100 × weight` (easy 1, medium 2, hard 3), normalized so the top topic is 100 (rounded in the UI). The radar shows the top 16 topics.
- **Trending ("Asked the most this month")** = questions in `30days` ranked by how many distinct companies list them (ties by title); chips show the top 3 companies by frequency.
- **Jobs/Internships header:** open roles = `is_active` rows; new this week = `date_posted` within 7 days (viewer's local date; db.ts uses America/Chicago); companies = distinct `company` among active rows.
- **Hide visa blockers** = not `no_sponsorship` and not `requires_us_citizenship` (only Simplify labels these, so it hides known blockers rather than promising sponsorship; say so if used).
- Company display hue: `content/brand.json` `companyHues` (Google = teal, Meta = cobalt, …).

## Named queries (`npx tsx pipeline/db.ts --list`)

| Name | Params | Use for |
|---|---|---|
| `company_question_count` | company, window | Header counts: in window, all windows, last 30 days |
| `top_questions` | company, window, limit, free_only | Ranked list exactly as the All questions list (sorted by Frequency) |
| `difficulty_mix` | company, window | Easy/Medium/Hard counts + % |
| `top_topics` | company, window, limit | Topic Chart scores (same formula as UI) + question counts |
| `trending_questions` | limit | "Asked the most this month" |
| `hardest_companies` | window, min_questions, limit | Highest Hard % (min sample size) |
| `companies_by_topic` | topic, window, min_questions, limit | Which companies lean on a topic (share of questions) |
| `frequency_movers` | company, limit | 30-day frequency vs all-time (rising now) |
| `posting_summary` | kind | Jobs/Internships header stats |
| `top_hiring_companies` | kind, days, limit | Most new postings in the last N days |
| `posting_breakdown` | kind | Remote/hybrid/on-site, visa flags, FAANG+ |

`kind` is `internships` (default) or `jobs`.

### Example invocations

```powershell
npx tsx pipeline/db.ts --named=top_questions --company=Google --window=30days --limit=10
npx tsx pipeline/db.ts --named=difficulty_mix --company=Google --window=all_time
npx tsx pipeline/db.ts --named=top_topics --company=Google --window=30days --limit=5
npx tsx pipeline/db.ts --named=trending_questions --limit=10
npx tsx pipeline/db.ts --named=hardest_companies --window=all_time --min_questions=100
npx tsx pipeline/db.ts --named=companies_by_topic --topic="Dynamic Programming" --min_questions=100
npx tsx pipeline/db.ts --named=frequency_movers --company=Amazon --limit=5
npx tsx pipeline/db.ts --named=posting_summary --kind=internships
npx tsx pipeline/db.ts --named=top_hiring_companies --kind=internships --days=7
npx tsx pipeline/db.ts --named=posting_breakdown --kind=jobs
npx tsx pipeline/db.ts "SELECT count(*) AS companies FROM lc_companies"
npx tsx pipeline/db.ts --check   # proves personal tables / writes are blocked
```

Every result prints `provenance` (exact SQL with params inlined) and `ranAt`. Copy both into the Fact's
`source: { kind: "sql", query, ranAt }`.

## Raw SELECT rules (`db.ts` validator)

Single `SELECT`/`WITH` statement; only the 8 tables above (CTEs are OK); only built-in
aggregate/window/string/date functions (no RPCs such as `landing_stats()`); no `auth.` / `pg_catalog.` schema;
runs in `BEGIN READ ONLY … ROLLBACK` with a 15s timeout.
