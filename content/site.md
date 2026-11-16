# Vantage — product facts for videos

Facts here may be used in videos with provenance `{ "kind": "site.md" }`.
Only state what is written here. Anything marked `TODO:` is unconfirmed and must NOT be used in a video.

Sources: Vantage repo (`recruitLens`: `src/lib/billing.ts`, `src/lib/legal.ts`,
`src/components/landing/LandingPage.tsx`, `CLAUDE.md`) and the live site meta tags, read 2026-11-16.
Re-check with `/refresh-site` when the site changes.

## What it is

- **Name:** Vantage
- **URL:** https://www.vantageprep.dev (say "vantageprep dot dev" in narration)
- **One-liner (site og:title):** "Vantage: internships, new-grad roles and interview prep"
- **Landing headline:** "LeetCode Premium is too expensive. So we made our own."
- **Landing pitch:** "Company-tagged interview questions and every internship and new-grad job posting, in one place."
- **Not affiliated with LeetCode** (stated in the site footer). Never imply an affiliation.

## Features

### Company Questions
- "Know what each company actually asks." Pick a company and see the questions its interviewers have been asking, ranked by how often they come up.
- Narrow by when it was asked: last 30 days, 3 months, 6 months, or all time.
- Filter by topic (e.g. Arrays to Dynamic Programming), by difficulty, and "Free only" (hide LeetCode Premium-only problems).
- Sort by frequency or by name.
- Trending questions: questions asked by the most companies in the last 30 days.
- Company tiles show distinct questions, how many were asked in the last 30 days, and the Easy/Medium/Hard mix.
- Connect your LeetCode account and solved problems check themselves off.
- Pin target companies and mark the ones you're interviewing with.
- Coverage: about 470 companies (exact current counts must come from a DB query, not from here).

### Jobs and internships
- "Three job sources. One feed." Internships and new-grad roles from three job sources, merged and de-duplicated, updated every 30 minutes.
- Internships and new-grad roles each have their own tab.
- Skip roles that need US citizenship or won't sponsor a visa.
- Filter by remote, hybrid or on-site.
- Closed postings drop off on their own.
- Job alerts: email alerts for new postings matching your companies, locations and roles (instant or daily).

## Price and trial

- **Free trial:** 3 days, no card needed ("Try it free for 3 days").
- **Plans:** $7/month · $15 every 3 months · $50/year. Every feature on every plan. Cancel anytime.
- **Comparison used on the landing page:** LeetCode Premium monthly plan at its regular price, $39/month (as of October 2026). Only use this comparison with that date qualifier.

## Rooted giveback

- 20% of revenue goes to **Rooted Immigrant Collective**, an immigrant collective in Austin, Texas that supports undocumented students across Central Texas.
- Ad line: "20% of revenue supports Rooted Immigrant Collective."

## Where the data comes from (say this accurately)

- Company question frequencies come from a public, crowd-sourced dataset of LeetCode company tags (`liquidslr/leetcode-company-wise-problems`), per time window.
- Describe them as "most frequently reported" / "top by frequency". **Never** say "Google asks this X% of the time" or present frequency as a probability.
- Job postings are aggregated from three public GitHub job lists (jobright-ai, speedyapply, SimplifyJobs).
- TODO: confirm whether you want the data sources named on screen (e.g. small "Source: public LeetCode company-tag data" footnote).

## Tone

- Direct, peer-to-peer, student-friendly. Short sentences. Confident, not hype.
- No fake urgency, no "secret hack" or "guaranteed offer" claims.
- Respectful of LeetCode: Vantage is a cheaper alternative, not "LeetCode is a scam".
- TODO: any words or topics you want to avoid?

## Content pillars

1. **Company question intel:** what a specific company asks most (top questions, difficulty mix, top topics, time-window changes).
2. **Trends:** questions trending across companies in the last 30 days, and movers between time windows.
3. **Topic deep-dives:** which topics dominate at which companies ("DP-heavy companies", "graph-heavy companies").
4. **Hiring market pulse:** new internships and new-grad postings this week, companies posting the most, visa-sponsoring roles, remote vs on-site.
5. **Prep strategy:** how to use the data (start with the 30-day list, then filter by topic), always grounded in a real view.

## Ad wording (end card)

- **Headline:** "Every company's questions. One place."
- **Subline:** "Try Vantage free for 3 days — vantageprep.dev"
- **Optional third line:** "20% of revenue supports Rooted Immigrant Collective."
- Do not use "Only on Vantage" (not literally true: the same question data exists on LeetCode Premium and in a public dataset).
- Alternate headlines: "Prep smarter on Vantage" · "Company questions + every internship, one place."
