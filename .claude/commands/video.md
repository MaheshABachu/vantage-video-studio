---
description: One idea → one Vantage video brief (plan → data → captures → validated script)
argument-hint: "<one-sentence idea>"
---

Turn this idea into a finished, validated brief: **$ARGUMENTS**

If the user attached screenshots, copy them into the brief's `captures/` as `attached-<n>.png`, read them,
and use what they show as extra facts (`source: { kind: "capture", file: "captures/attached-<n>.png" }`).

## Rules (non-negotiable)

- **Accuracy:** every number, name or claim in narration, on-screen text or captions must be a fact in
  `data.json` from a recorded query (`queries.json`), a capture, or `content/site.md`. Never invent or
  compute numbers in your head — if you need a derived number (sum, share, difference), add a query that returns it.
- **Frequency wording:** "top by frequency", "most frequently reported". Never "asked X% of the time" or
  "Google asks this 78% of the time". Don't name data sources. Follow tone + ad wording in `content/site.md` and the user's style rules in `content/video-style.md` (read it before writing the script).
- **Read only:** query only through `pipeline/db.ts` (no Supabase MCP); never touch the Vantage repo.
- **Privacy:** captures run on the test account; `capture.ts` hides personal UI and refuses to save if any is visible.
  Never plan a capture of the account menu, job alerts, or solved/progress state.
- Windows: run commands with `npx tsx ...` from the repo root.

## Steps

1. **Brief.** `npx tsx pipeline/brief.ts new "<idea>" --slug=<short-slug>` → prints `<brief-id>`.
   In `briefs/<brief-id>/brief.md` add a few lines under Notes: angle, audience, the 3–5 facts that will carry it,
   theme (light/dark — pick what suits the video; default dark).

2. **Plan** → `briefs/<brief-id>/plan.json` (schema `BriefPlan` in `pipeline/types.ts`):
   - `queries`: prefer named queries from `content/data-model.md` (`{ "id", "purpose", "named", "params" }`);
     raw `{ "sql" }` only when no named query fits. Pick the time window deliberately (UI default `all_time`;
     `30days` for "right now"). Fetch a little more than you'll show (e.g. limit 10 for a top 5).
   - `captures`: built from `content/site-map.json` views (`reach` steps, filters, `zoomTargets` as `focus`).
     Replace every `<Company>` / `<Topic>` / `<Label>` placeholder. Use `"output": "screenshot"`, the
     `tall` viewport (1440×1400) for company views so list + chart are both visible, and the video's theme.
     Set filters explicitly (time window, sort) so the capture matches the queries.
     Order `focus` so scenes can reference them by index.

3. **Data.** `npx tsx pipeline/run-queries.ts <brief-id>` → `queries.json` (rows + `provenance` + `ranAt`).
   Read the results. If something looks off (empty rows, wrong company name casing), fix plan.json and re-run with `--force`.

4. **Capture.** `npx tsx pipeline/capture.ts <brief-id>` → `captures/<id>.png` + `<id>.json`.
   Look at every PNG (Read tool). Confirm: right view, right filters, nothing personal visible, focus boxes found.
   Fix selectors/steps and re-run with `--only=<capture-id>` until clean.

5. **Cross-check.** Compare what the captures show (each `<id>.json` has the focus elements' visible text) with
   the query results: header counts, first rows' titles, difficulty and frequency %. If they disagree, **prefer the
   DB**, add a line to `data.json` `notes`, and tell the user what differed.

6. **Facts** → `briefs/<brief-id>/data.json` (`{ "facts": [...], "notes": [...] }`). For each fact you'll use:
   - `sql`: `source.query` = the result's `provenance` **verbatim**, `source.ranAt` = its `ranAt`; `value` copied from the rows
     (numbers as they appear, e.g. `78.6`; arrays as `"Array, Hash Table"`).
   - `capture`: `source.file` = `captures/<id>.png`; value must appear in that capture's recorded text.
   - `site.md`: value must appear verbatim in `content/site.md` (e.g. the trial line, prices).
   - Question facts use the convention `q<rank>.title`, `q<rank>.difficulty`, `q<rank>.frequency`, `q<rank>.topics`
     — `rankedList` / `questionCard` reference the `.title` ids and the renderer finds the siblings.
   - Ids: lowercase, `a-z0-9-_.`.

7. **Script** → `briefs/<brief-id>/script.json` (schema `VideoScript`):
   - Set `theme` and, for single-company videos, `company` (gives the video that company's hue, as on the site).
   - Scene 0 is a `hook`: the first sentence must make a CS student stop scrolling (a surprising fact, a question, a stake).
   - Mix real captures (`captureFocus` with `captureId` + `focusIndex`, short `caption`) with native scenes
     (`rankedList` ≤ 7 items, `questionCard`, `statCallout` ≤ 3 facts). Give every `statCallout` short on-screen
     `labels` (one per fact, e.g. `"are Medium"`, `"questions in the last 30 days"`) — they're validated too. Real UI early — it proves the data is real.
   - Last scene: `adCard` with headline **"Every company's questions. One place."** and subline
     **"Try Vantage free for 3 days — vantageprep.dev"** (or another wording listed in site.md).
   - Follow the structure in `content/video-style.md`: no site walkthrough scene after the hook; a `priceCompare` scene (facts `$39/month`, `$7/month`, `October 2026` from site.md, labels LeetCode Premium / Vantage, note with the as-of date) right before the `adCard`.
   - Narration never mentions Vantage before the closing price + ad scenes; the last scene says "Find company-tagged questions on Vantage." then the trial line (see `content/video-style.md`).
   - `sceneNarration`: one entry per scene, 75–150 words total, written for the ear: short sentences,
     say "vantageprep dot dev", round only where natural ("about 79 percent" is fine for 78.6), no lists of numbers.
   - `captions`: tiktok + instagram (1–2 lines + CTA), youtubeTitle (≤ 100 chars), youtubeDescription;
     `hashtags` like `#leetcode #codinginterview #<company>`.

8. **Validate.** `npx tsx pipeline/steps/01-validate.ts <brief-id>`. Fix every error and re-run until it prints
   `✓ ... is valid — status: scripted`. Never weaken a fact to pass — fix the script or add a query.

9. **Record** the topic: append `{ "briefId", "idea", "pillar", "company"?, "date" }` to the `topics` array in
   `content/topics-used.json`.

10. **Show the user**: the script (scene by scene: type, on-screen content, narration), the facts used with their
    source query ids, any cross-check notes, and one representative capture. Then ask **"Render now?"**
    - On yes: `npm run build -- <brief-id>` (voice → captions → render → upload kit). Then read
      `build/transcript-check.txt` (mispronunciations), render a few stills or watch `build/final.mp4` if possible,
      and give the user the MP4 path + `UPLOAD_KIT.md`.
    - On no: the brief stays `scripted`; `/auto` or `npm run build -- --all-ready` renders it later.
