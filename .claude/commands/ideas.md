---
description: Propose N video ideas grounded in what Vantage's data shows right now
argument-hint: "[n] (default 10)"
---

Propose new video ideas for Vantage. Count: **$ARGUMENTS** (if empty, use 10).

## Steps

1. Read `content/site.md` (pillars, tone, ad wording), `content/topics-used.json` (already made),
   and `ideas/backlog.json` (proposed / approved / rejected / used). Never repeat a used or rejected idea,
   or one that's already proposed/approved, in substance (same company + same angle = repeat).

2. Get live signals: `npx tsx pipeline/ideas.ts signals` → read `out/idea-signals.json`
   (trending questions, internship/job pulse, top hiring companies this week, hardest companies,
   DP/graph-heavy companies, 30-day risers at the 16 featured companies). Run extra named queries from
   `content/data-model.md` if a thread looks promising (e.g. `top_questions` for a company in `30days`).

3. Write `n` ideas, spread across the five pillars (no more than ~40% from one pillar). Each one must be
   **grounded in a number you actually saw** in step 2 — mention it in `dataSketch`. Fields:
   - `title`: short, specific ("Amazon's top 5 questions this month")
   - `hook`: the first sentence of the video, written for the ear, true per the data
   - `pillar`: one of the site.md pillar names
   - `dataSketch`: which named queries/params, and the key number(s) seen
   - `viewsSketch`: which site-map views/filters to capture (e.g. "Company Questions → Meta, 30 days, sorted by frequency; Topic Chart")
   Frequency wording rules apply (never "asked X% of the time"); don't name data sources.

4. Save them to a temp JSON file (array of the 5 fields) in the scratchpad and run
   `npx tsx pipeline/ideas.ts add <file>`, then `npx tsx pipeline/ideas.ts list --status=proposed`.

5. Show the user the numbered list (title · pillar · hook · the grounding number) and ask which to
   approve, reject or edit. Apply answers with:
   - `npx tsx pipeline/ideas.ts set <n> approved` / `rejected`
   - `npx tsx pipeline/ideas.ts edit <n> --hook="..."`
   Numbers refer to positions in `ideas.ts list` (the whole backlog), so re-list after changes.
