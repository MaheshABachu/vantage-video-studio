---
description: Re-learn Vantage's brand, site map and data model after the site or schema changes
---

Refresh the studio's knowledge of Vantage. Everything is READ ONLY: never modify the Vantage repo
(`VANTAGE_REPO_PATH` in `.env`) or its database. Follow `content/site.md` privacy rules.

Optional focus from the user: $ARGUMENTS (e.g. "brand", "site-map", "data"; empty = all three).

## 1. Brand → `content/brand.json` + `src/compositions/brand/theme.ts`

1. Read `<repo>/src/styles/tokens.css`, `<repo>/src/styles/global.css` (`.tag`, `.card`, `.company-questions__*`,
   `.tab-bar__*`, `.logo*`), `<repo>/src/components/shared/Logo.tsx`, `<repo>/src/lib/companyColors.ts`,
   and `<repo>/index.html` (font imports).
2. Update `content/brand.json` for any changed token, component size, font or company hue. Keep `styleGuide` accurate.
3. `npx tsx pipeline/tools/check-brand.ts` must print "matches the live site". Fix brand.json until it does.
4. `npx tsx pipeline/tools/gen-theme.ts` (regenerates theme.ts; never hand-edit it).
5. `npx tsx pipeline/tools/brand-refs.ts` (re-captures `content/brand-refs/`, personal UI hidden). Look at them.
6. Render `npx remotion still src/index.ts BrandTestSheet-dark out/brand/test-sheet-dark.png` (and `-light`),
   compare with `content/brand-refs/google-dark.png` / `google-light.png`, and show the user both.

## 2. Site map → `content/site-map.json`

1. Read the repo's `src/App.tsx`, `src/components/**` for new tabs, filters, `data-tour` attributes and ARIA labels.
2. Explore the logged-in site with `pipeline/vantage.ts` `openSession()` and `pipeline/tools/dump-landmarks.ts`
   (write a throwaway script under `out/`). Check every view in site-map.json still reaches and every selector
   still matches; add new views/filters/zoom targets.
3. Re-check `personalInfo.alwaysHide`: screenshot each view with the hide CSS applied and confirm no avatar,
   initial, email, username, solved/progress state or pins are visible.

## 3. Data model → `content/data-model.md` + `pipeline/db.ts`

1. Read new files in `<repo>/supabase/migrations/` since `content/data-model.md`'s date. Note new/changed columns
   on the 8 allowed tables and any new personal tables (add those to `PERSONAL_TABLES` in db.ts).
2. If the UI's math changed (frequency display, topic score, trending, posting counts), update the named
   queries in db.ts and the definitions in data-model.md so they still match the UI exactly.
3. `npx tsx pipeline/db.ts --check` must pass. Run every example in data-model.md and sanity-check results
   against what the live site shows (e.g. Google's header count and first 3 rows).
4. If a new table is needed, do NOT grant it yourself: give the user the GRANT + policy SQL to run.

## 4. Finish

Run `npm run lint`, summarize what changed (tokens, selectors, queries), and commit:
`chore(content): refresh site knowledge`.
