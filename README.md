# Vantage Video Studio

[![CI](https://github.com/MaheshABachu/vantage-video-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/MaheshABachu/vantage-video-studio/actions/workflows/ci.yml)

**An agent harness that turns a one-line idea into a fact-checked, on-brand short video, then publishes it.**

```
/video "Top Meta questions in the last 30 days"
```

Claude Code plans the video, pulls the numbers from a production database (read-only), screenshots the live
product, writes and validates a script, then voices, captions and renders a 1080×1920 Short. Every number on screen
traces back to a recorded SQL query or screenshot; a validator refuses anything it can't trace.

Built for [Vantage](https://www.vantageprep.dev), my interview-prep product. No LLM API keys: Claude Code is the
only model in the loop. Voice (Kokoro), captions (whisper.cpp) and rendering (Remotion) all run locally.

## Demo

<table>
  <tr>
    <td><img src="docs/media/frame-hook.png" width="180" alt="Hook scene"></td>
    <td><img src="docs/media/frame-list.png" width="180" alt="Top 5 questions"></td>
    <td><img src="docs/media/frame-stats.png" width="180" alt="Difficulty mix"></td>
    <td><img src="docs/media/frame-price.png" width="180" alt="Price comparison"></td>
  </tr>
</table>

▶ **Watch the output:** [Meta's top interview questions right now](https://youtube.com/shorts/KU6jdt-RTCY), made
end to end by this repo. Its full paper trail (plan, SQL with timestamps, screenshots, facts, script) is in
[`briefs/2026-12-05-meta-top-30-days/`](briefs/2026-12-05-meta-top-30-days).

## How it works

```mermaid
flowchart LR
  idea["/ideas or /video &quot;idea&quot;"] --> plan[plan.json]
  plan -->|run-queries.ts| q[(queries.json<br/>rows + SQL + ranAt)]
  plan -->|capture.ts<br/>Playwright| cap[captures/*.png<br/>+ visible text]
  q --> facts[data.json<br/>facts with provenance]
  cap --> facts
  facts --> script[script.json<br/>scenes cite fact ids]
  script --> val{01-validate}
  val -- unbacked number / banned claim --> script
  val -- ok --> build[TTS → captions → render]
  build --> mp4[final.mp4 + UPLOAD_KIT.md]
  mp4 -->|npm run publish| yt[YouTube]
```

The agent does the judgment work: the angle, which facts carry the story, the script. Deterministic tools do
everything that must be exact: SQL, screenshots, timing, rendering, uploading. Each step writes to disk and is
resumable, so the agent (or I) can stop anywhere, edit a file, and re-run only what changed.

More detail: **[docs/HARNESS.md](docs/HARNESS.md)**.

## Harness engineering highlights

- **Hallucination-proof numbers.** Scripts can't contain a raw number: scenes reference fact ids, and every fact
  carries provenance (the exact SQL and timestamp, a screenshot's recorded text, or a line in the product facts file).
  The validator extracts every number from narration, on-screen text and captions, including spelled-out ones
  the voice will say, and rejects anything no fact backs.
- **Defense in depth on production data.** A SQL allowlist (single `SELECT`, 8 non-personal tables, allowlisted
  functions), a Postgres role that can only read those tables, `default_transaction_read_only`, and every query
  inside `BEGIN READ ONLY … ROLLBACK`.
- **Privacy-checked screenshots.** Captures run on a test account, hide personal UI, then scan the page and
  refuse to save if anything personal is still visible.
- **Prompts with contracts.** Workflows are Claude Code slash commands ([`.claude/commands/`](.claude/commands)) with
  non-negotiable rules, typed artifacts (zod schemas) between steps, and human checkpoints only where the decision is
  mine ("Render now?", publishing).
- **Feedback that sticks.** My review notes go into [`content/video-style.md`](content/video-style.md); every future
  script follows them.
- **Built by the agent from a spec.** [`docs/PLAN.md`](docs/PLAN.md) is the original 9-phase spec I gave Claude
  Code; the git history has one commit per phase.

## Quick start

```powershell
npm i
npm test          # guardrail unit tests (validator, SQL guard, scheduling, caption alignment)
npm run lint      # eslint + typecheck (Remotion + pipeline)
npm run dev       # Remotion Studio with the committed fixture
```

Producing real videos needs access to Vantage's database and a test account (see `.env.example`), so the full
pipeline is mine to run. Setup and day-to-day usage: **[docs/USAGE.md](docs/USAGE.md)**.

## Stack

TypeScript · Claude Code (slash commands as the agent runtime) · Remotion + React · Playwright · Postgres
(Supabase) · Kokoro TTS · whisper.cpp · zod · Vitest · YouTube Data API

## Repository layout

```
.claude/commands/   the agent workflows: /video, /ideas, /auto, /refresh-site
pipeline/           tools the agent calls: db guard, queries, captures, build steps 01–06, publish
src/compositions/   Remotion template: ShortVideo, scenes, brand theme (generated from the product's tokens)
content/            product facts, brand tokens, site map, data model, video style guide
briefs/<id>/        one folder per video: plan, queries, captures, facts, script, upload kit
tests/              guardrail tests
docs/               harness design, operating manual, original spec
setup/              SQL for the read-only database role
```

## License

Code: [MIT](LICENSE). The Vantage name, logo, brand tokens, product screenshots and video content are © Vantage and
not covered by the MIT license. Remotion is used under its own license (free for individuals and small teams).
