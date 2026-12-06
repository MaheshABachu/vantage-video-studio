> **About this file.** This is the original spec I handed to Claude Code before any code existed. The agent built the
> studio phase by phase from it (see the git history: one commit per phase). It is kept as written, including
> decisions that later changed (e.g. the ad line). The current behaviour is documented in [HARNESS.md](HARNESS.md).

# Build Plan: Vantage Short-Form Video Studio (Phases 1–9)

> Phase 0 (repo hygiene) is already done. Save this as `PLAN.md` in the root of `videoTrial` and tell Claude Code: "Read PLAN.md and execute it phase by phase, starting with Phase 1."

## Goal

A local video studio for **Vantage (https://www.vantageprep.dev/)**, driven entirely from Claude Code (no LLM API keys — Claude Code does the thinking on my subscription).

I describe a video in one sentence, e.g.:

> "Most asked Google questions and the data around it. End with an ad: Only on Vantage."

…and Claude Code figures out the rest on its own:
- **Data** — pulls exact numbers from Vantage's **Supabase** database (read-only).
- **Visuals** — signs into the site with a test account, navigates to the right page, applies the right filters, and captures it.
- **Look** — every video uses **Vantage's actual design system** (colors, fonts, pills, cards), so it feels like the product.

Three workflows:
1. **`/ideas [n]`** — generate a backlog of ideas to approve.
2. **`/video "<idea>"`** — one idea → one finished video. (Screenshots optional: if I attach some, use them too.)
3. **`/auto <n>`** — pick `n` approved ideas and produce `n` videos with no further input.

Output: 9:16 MP4 + upload kit; I post manually via Buffer's free plan. Everything runs locally and free: Claude Code for writing, Kokoro for voice, local Whisper for captions, Remotion for rendering.

## Ground rules for Claude Code

1. **Do not modify existing logic.** **Never modify the Vantage app repo or its database** — read only.
2. **Work phase by phase.** Show me how to verify each phase and wait for my OK. Push-notify me when each phase is done.
3. **Windows-first.** PowerShell on Windows. `path.join`, no bash-only commands.
4. **TypeScript everywhere**, run with `tsx`.
5. **Resumable.** Every step writes to disk and is skipped on re-run unless `--force`.
6. **Accuracy.** Every number, name, or claim in a video must come from a recorded Supabase query, a capture, or `content/site.md`. Record provenance for each fact. Never invent stats.
7. **Privacy.** Only query non-personal tables (questions, companies, jobs, internships, aggregates). Never select user emails, names, usernames, or per-user progress. Captures use a test account; redact anything personal that still appears.
8. **Secrets in `.env` only**, gitignored. No Supabase service-role key anywhere in this repo.
9. **Commit at the end of each phase.**
10. If something here is wrong or there's a clearly better approach, tell me before building it.

## Open decisions (ask me at the start of Phase 1)

- Path to the **Vantage app repo** on my machine (used read-only for routes, design tokens, and data model)
- Which **Supabase project** is Vantage's, and which tables hold questions / companies / jobs / internships
- What the **Frequency %** column means and where question data comes from, so scripts describe it correctly
- Ad end-card wording (default "Only on Vantage" — flag it if "only" may not be literally true and suggest alternatives)
- Test account credentials for captures (dedicated account, not mine)
- Kokoro voice (generate samples of ~5 voices for me to pick)

---

## Core concept: the Brief

Every video is a **brief folder**. All workflows create/fill briefs; one build pipeline turns any ready brief into a video.

```
briefs/
  2026-11-16-google-top-questions/
    brief.md            ← the idea in plain words
    plan.json           ← what data to query + which pages/states to capture (written by Claude Code)
    data.json           ← facts, each with provenance (SQL query or capture)
    captures/           ← screenshots/recordings taken by capture.ts (+ any I attached)
    script.json         ← VideoScript (validated)
    status.json         ← draft | scripted | rendered | posted
    build/              ← gitignored: redacted images, audio.wav, captions.json, final.mp4
    UPLOAD_KIT.md
ideas/backlog.json
content/
  site.md              ← product facts, tone, content pillars, ad wording
  brand.json           ← extracted design tokens (Phase 2)
  site-map.json        ← routes, filters, selectors, how to reach each view (Phase 2)
  data-model.md        ← relevant tables/columns + safe example queries (Phase 2)
  topics-used.json
```

---

## Target structure

```
videoTrial/
  .claude/commands/
    ideas.md  video.md  auto.md  refresh-site.md
  briefs/  ideas/  content/
  src/
    compositions/
      ShortVideo.tsx
      brand/            ← theme.ts generated from brand.json, fonts, logo
      scenes/           ← Hook, CaptureFocus, StatCallout, RankedList, QuestionCard, AdCard
      components/       ← Captions, DifficultyPill, FrequencyBar, Card, Highlight
    Root.tsx
  pipeline/
    config.ts  types.ts
    providers/tts.ts    ← Kokoro
    db.ts               ← read-only query helper
    capture.ts          ← Playwright: login + navigate + capture per plan.json
    steps/
      01-validate.ts
      02-prepare-images.ts
      03-tts.ts
      04-transcribe.ts
      05-render.ts
      06-upload-kit.ts
    build.ts            ← `npm run build -- <brief-id> | --all-ready`
```

---

## Phase 1 — Config, types, product content

- Install `tsx`, `zod`, `dotenv`.
- Zod schemas in `pipeline/types.ts`:
  ```ts
  Fact = { id: string; label: string; value: string | number;
           source: { kind: "sql"; query: string; ranAt: string } | { kind: "capture"; file: string } | { kind: "site.md" } }

  CapturePlan = { id: string; route: string; steps: Step[]; viewport: { w: number; h: number };
                  output: "screenshot" | "video"; focus?: { selector: string; description: string }[] }

  Scene =
    | { type: "hook"; text: string }
    | { type: "captureFocus"; captureId: string; focusIndex?: number; caption?: string } // zoom into a real UI capture
    | { type: "statCallout"; factIds: string[] }        // big animated numbers
    | { type: "rankedList"; title: string; factIds: string[] }   // rebuilt natively in Vantage style
    | { type: "questionCard"; factIds: string[] }       // single question: title, difficulty, topics, frequency
    | { type: "adCard"; headline: string; subline?: string };    // always last

  VideoScript = { title: string; scenes: Scene[]; sceneNarration: string[];
                  captions: { tiktok: string; instagram: string; youtubeTitle: string; youtubeDescription: string };
                  hashtags: string[] }
  ```
- Draft `content/site.md` from the live site and the Vantage repo (mark unknowns `TODO:`): what it is, features, price/trial, Rooted giveback, tone, **content pillars**, ad wording.
- `.env.example`: `VANTAGE_URL`, `VANTAGE_REPO_PATH`, `TEST_ACCOUNT_EMAIL`, `TEST_ACCOUNT_PASSWORD`, `SUPABASE_READONLY_DB_URL`, `TTS_VOICE`, `TTS_SPEED`, slot times.

**Verify:** `npx tsx pipeline/config.ts` loads; schemas compile.

## Phase 2 — Site knowledge: brand, map, data (`/refresh-site`)

This phase teaches the studio what Vantage looks like, where things are, and what data exists. Package it as `.claude/commands/refresh-site.md` so I can re-run it whenever the site changes.

**2a. Brand extraction → `content/brand.json` + `src/compositions/brand/theme.ts`**
- Primary source: the Vantage repo (Tailwind config, CSS variables, global styles, font imports, logo/favicon assets, component styles for difficulty pills, cards, frequency bars, buttons).
- Cross-check against the live site with Playwright: `getComputedStyle` on key elements (page background, cards, primary text, muted text, accent, Easy/Medium/Hard pills, progress bars, tabs, inputs), plus border radius, shadows, spacing, and font families/weights for headings, body, and numbers.
- Get the actual font files (from the repo or Google Fonts) and load them in Remotion so text renders identically.
- Write a short **style guide** section in `brand.json` (e.g. "warm off-white background, white rounded cards, teal accent, monospace numerals, soft colored difficulty pills"), and save 3–4 reference captures to `content/brand-refs/`.
- Render a **brand test sheet** composition (palette swatches, type scale, a DifficultyPill row, a FrequencyBar, a Card) and show it to me next to a real capture.

**2b. Site map → `content/site-map.json`**
- Read the Vantage repo's routes, and explore the logged-in site with Playwright (test account): tabs (Company Questions, Jobs, Internships), company selector, filters (time window, difficulty, free/premium, sort by frequency), topic filter.
- For each view record: route, how to reach it (clicks/URL params), stable selectors (prefer `data-testid`/roles/text over CSS classes), which elements are worth zooming into, and what personal info appears (username chip, avatar, progress) so it can be hidden.
- Login: save Playwright `storageState` to a gitignored file and reuse it; re-login automatically when it expires.

**2c. Data model → `content/data-model.md` + `pipeline/db.ts`**
- Two read-only access paths:
  - **Claude Code**: Supabase MCP configured **read-only** and scoped to the Vantage project, for exploring and writing queries interactively.
  - **Pipeline scripts**: `SUPABASE_READONLY_DB_URL` — a Postgres connection using a **dedicated read-only role** with `SELECT` only on the non-personal tables. Give me the exact SQL to create that role; I'll run it myself.
- Document relevant tables/columns, how frequency is computed, and 8–10 safe example queries (e.g. top N questions for a company by frequency, difficulty breakdown per company, most common topics per company, companies with the most new internships this week).
- `db.ts`: run a named query or raw `SELECT`; reject anything that isn't a single `SELECT`; return rows + the exact query text for provenance.

**Verify:** the brand test sheet looks like Vantage when compared to a real capture; `site-map.json` covers every main view; the example queries return sensible results; no personal tables are reachable from `db.ts`.

## Phase 3 — `/video "<idea>"`: plan → data → capture → script

Create `.claude/commands/video.md`. Given a one-line idea (and optional attached screenshots), Claude Code:

1. Creates a brief folder (slug + date) with `brief.md`.
2. Writes `plan.json`: the queries it needs (using `data-model.md`) and the views to capture (using `site-map.json`) — e.g. for "most asked Google questions": top questions for Google by frequency, difficulty breakdown, top topics; capture Company Questions → Google sorted by frequency, focused on the question list and the topic chart.
3. Runs the queries via `db.ts` → `data.json` facts with provenance.
4. Runs `npx tsx pipeline/capture.ts <brief-id>` → captures with personal elements hidden (prefer hiding via CSS injection before the shot; fall back to blur in step 02).
5. **Cross-checks** that numbers visible in the captures match the query results; if they disagree, prefer the DB, note it, and tell me.
6. Writes `script.json`: hook in the first sentence, 75–150 words total, scenes mixing real captures (`captureFocus`) with native Vantage-styled scenes (`rankedList`, `statCallout`, `questionCard`), narration written for the ear, final `adCard`.
7. Runs `01-validate.ts`: schema valid, all ids exist, every number in the narration exists in `data.json`. Fix and re-run until it passes.
8. Shows me the script + facts used and asks "Render now?" → on yes, `npm run build -- <brief-id>`.

If I attach screenshots, treat them as extra captures and extract facts from them too (provenance `capture`).

**Verify:** `/video "Most asked Google questions and the data around it. End with an ad: Only on Vantage."` produces a brief whose facts match the site exactly and whose captures show no personal info.

## Phase 4 — Images, voice, captions

- `02-prepare-images.ts`: apply any remaining redactions, normalize sizes, save to `build/`.
- `03-tts.ts`: **Kokoro-82M** via `kokoro-js` on CPU (`onnx-community/Kokoro-82M-v1.0-ONNX`, start with `dtype: "q8"`). Load the model once per run. Synthesize **per scene** so scene durations come from the audio; concatenate with ~150ms gaps → `audio.wav` + `scene-timings.json`. Generate voice samples for me first.
- `04-transcribe.ts`: Remotion's local Whisper (`@remotion/install-whisper-cpp` + `@remotion/captions`) for word timestamps, corrected against the script text (question titles, brand names). If whisper.cpp won't run on Windows, stop and tell me.

**Verify:** audio sounds right; captions line up and spell question names correctly.

## Phase 5 — Template in Vantage's style

- `ShortVideo.tsx`: 1080×1920, 30fps, duration from `scene-timings.json`, capped at 89s; `calculateMetadata` from props; **no hardcoded content**.
- **All styling comes from `theme.ts`** (generated from `brand.json`) — no ad-hoc colors or fonts.
- Scenes:
  - **CaptureFocus** — real capture on a brand-colored background, smooth zoom/pan into the focus element, highlight outline in the accent color.
  - **RankedList / QuestionCard / StatCallout** — rebuilt natively with Vantage-styled components (DifficultyPill, FrequencyBar, Card, monospace numerals) so they're crisp at 1080p and animate nicely.
  - **Hook** — big text in the brand heading font.
  - **AdCard** — Vantage logo, ad headline, price/trial line, URL, Rooted giveback line if in `site.md`.
- Captions in the brand font, kept out of the bottom ~20% and right ~15%.
- Fixture brief for Studio previews.

**Verify:** side by side with the live site, the video reads as the same product.

## Phase 6 — Build command

- `npm run build -- <brief-id>` runs steps 01→06; `--all-ready` builds all `scripted` briefs; `--force`, `--from=<step>`.
- Render with `@remotion/bundler` + `@remotion/renderer` (`renderMedia`), H.264 + AAC → `build/final.mp4`. Bundle once per run.
- `06-upload-kit.ts` → `UPLOAD_KIT.md`: file path, captions per platform, YouTube title/description, hashtags (code blocks), suggested slot time, checklist (TikTok AI-content label; YouTube "altered or synthetic content" if applicable).
- Update `status.json`; one failed brief doesn't block others; open the folder in Explorer at the end.

**Verify:** the Google brief renders to a watchable MP4 with an upload kit.

## Phase 7 — `/ideas [n]`

- Read `site.md` (pillars), `topics-used.json`, `backlog.json`, and **query the database for what's interesting right now** (e.g. companies with the most new postings this week, biggest frequency movers, hardest companies by Hard %).
- Propose `n` (default 10) ideas, each with title, hook, pillar, and a sketch of the data + views it needs. No repeats of used/rejected ideas.
- Append as `proposed`; show a numbered list; let me approve/reject/edit in chat.

**Verify:** 10 distinct ideas, each grounded in real current data.

## Phase 8 — `/auto <n>`

- Take the top `n` `approved` ideas (if not enough, generate and ask me to approve — unless I said "don't ask", then pick the best and note which).
- Run the `/video` flow for each without stopping for approval, then `npm run build -- --all-ready`.
- Print a summary (titles, durations, paths) and push-notify me.

**Verify:** `/auto 2` produces 2 finished videos with no input after approval.

## Phase 9 — README + polish

- README: setup (`.env`, read-only DB role, Supabase MCP read-only, test account, voice), `/refresh-site`, the three workflows with examples, re-rendering after editing `script.json`.
- `npm run studio:brief -- <brief-id>` to preview a brief in Remotion Studio.

---

## Later (not now)

Chatterbox (MIT) voice cloning, background music with ducking, Buffer API scheduling, scheduled `/auto` via `claude -p`.

## Non-goals for v1

No direct platform API posting · no writes to Vantage's DB or repo · no AI-generated stock footage.

## Definition of done

I type `/video "<one sentence>"` and get an accurate, on-brand video built from real Vantage data and real Vantage UI, ending with the ad card; `/ideas` and `/auto <n>` work end to end; the Vantage repo/DB are untouched; each phase committed.