# Vantage video studio

A local studio that turns a one-line idea into a short vertical video (1080×1920 MP4) about
[Vantage](https://www.vantageprep.dev). The numbers come from Vantage's database (read-only), the screenshots
come from the live site, and the visuals use Vantage's design system. It runs from Claude Code with no LLM
API keys. Voice is Kokoro (local), captions are whisper.cpp (local), rendering is Remotion.

```
/ideas 10                          → backlog of data-grounded ideas to approve
/video "Top Amazon questions…"     → one idea → validated brief → (Render now?) → final.mp4 + UPLOAD_KIT.md
/auto 3                            → top 3 approved ideas → 3 finished videos, no questions asked
```

---

## Setup (once)

1. **Install**: `npm i`. Node 22 or newer; this project uses 24.
2. **`.env`**: copy `.env.example` to `.env` and fill it in:
   - `VANTAGE_REPO_PATH`: local path to the Vantage app repo. It is only read, never modified.
   - `TEST_ACCOUNT_EMAIL` / `TEST_ACCOUNT_PASSWORD`: a dedicated test account, not your own.
   - `SUPABASE_READONLY_DB_URL`: the `video_readonly` role on the session pooler (see step 3).
   - `TTS_VOICE` (default `af_heart`) and `TTS_SPEED` (default `1.0`).
   - `SLOT_TIMES` / `SLOT_TIMEZONE`: suggested posting slots for the upload kit.
3. **Read-only DB role**: run `setup/01-readonly-role.sql` once in the Supabase SQL editor. It allows SELECT on
   8 non-personal tables only and forces every session read-only. Then check isolation:
   `npx tsx pipeline/db.ts --check` should print `Isolation OK`.
4. **Test account access**: run `setup/02-test-account-access.sql` so captures never hit the paywall.
5. **Voice**: listen to the samples with `npx tsx pipeline/tools/voice-samples.ts`, which writes to
   `out/voices/*.wav`. Set `TTS_VOICE` to the one you like.
6. **Whisper**: whisper.cpp 1.5.5 and the `small.en` model download into `.cache/whisper/` on first use (~500 MB).
7. **Check the config**: `npm run config` prints the resolved settings, with secrets shown only as set or MISSING.

The Supabase MCP in Claude Code is not used by the pipeline. All queries go through `pipeline/db.ts` as `video_readonly`.

---

## The three workflows

### `/video "<idea>"`

Example: `/video "Top Amazon questions in the last 30 days"`

Claude Code runs these steps:

1. **brief**: creates `briefs/<date>-<slug>/`
2. **plan**: writes `plan.json`, the queries to run and the views to capture
3. **queries**: runs them (`pipeline/run-queries.ts`) and saves `queries.json` with the exact SQL and timestamps
4. **captures**: runs `pipeline/capture.ts`. It logs in, sets the filters and takes screenshots with personal UI hidden. It refuses to save a shot if anything personal is still visible.
5. **cross-check**: compares the numbers visible in each capture with the DB results
6. **data + script**: writes `data.json` (facts with provenance) and `script.json`
7. **validate**: runs `01-validate`, which rejects any number that isn't backed by a fact, any frequency described as a probability, and any banned wording
8. **review**: shows you the script, then asks **Render now?**

Attach screenshots to the message and they're used as extra facts.

### `/ideas [n]`

Reads the content pillars, the topics already used and the backlog, then pulls live signals with
`npx tsx pipeline/ideas.ts signals`: trending questions, hiring this week, risers, hardest companies.
It then proposes `n` ideas, each grounded in a real number. Approve, reject or edit them in chat, or by hand:

```powershell
npx tsx pipeline/ideas.ts list
npx tsx pipeline/ideas.ts set 3 approved
npx tsx pipeline/ideas.ts edit 4 --hook="Uber's interviews are the hardest on Vantage."
```

### `/auto <n>`

Takes the top `n` approved ideas and runs `/video` for each without stopping. It then renders everything with
`npm run build -- --all-ready` and sends you a push notification with a summary.
Use `/auto 3 don't ask` to let it pick ideas itself when fewer than `n` are approved.

---

## Build pipeline

```powershell
npm run build -- <brief-id>            # one brief → briefs/<id>/build/final.mp4 + UPLOAD_KIT.md
npm run build -- --all-ready           # every brief with status "scripted"
npm run build -- <brief-id> --force    # redo every step
npm run build -- <brief-id> --from=03-tts   # redo from a step on (e.g. after changing TTS_VOICE)
```

| Step | Output (in `briefs/<id>/build/`, gitignored) |
|---|---|
| `01-validate` | Status changes to `scripted` |
| `02-prepare-images` | `images/`: captures used by the script, with any `redact` boxes baked in |
| `03-tts` | `audio.wav`, `scene-timings.json`. One Kokoro clip per scene, so scene lengths follow the voice |
| `04-transcribe` | `captions.json` with word timings from whisper.cpp, aligned to the script's exact words. Also `transcript-check.txt` |
| `05-render` | `final.mp4`: Remotion `ShortVideo`, H.264 + AAC, at most 89s |
| `06-upload-kit` | `../UPLOAD_KIT.md`: captions per platform, YouTube title and description, hashtags, slot, checklist |

Every step caches its output, so re-running is cheap. Status moves `draft → scripted → rendered`. Set it to
`posted` yourself in `status.json` once the video is out.

### Re-rendering after editing `script.json`

Edit the narration, captions or scenes, then run `npm run build -- <brief-id>`. Validation runs again. Only scenes
whose narration changed get new voice clips, then captions are redone and the video re-renders.
If you change a number, add or fix the matching fact in `data.json` first. Validation won't let an unbacked
number through.

### Previewing

```powershell
npm run studio:brief -- <brief-id>   # Remotion Studio with this brief (silent preview before 03-tts)
npm run dev                          # Studio with the committed fixture (composition "ShortVideo")
```

---

## Keeping site knowledge fresh: `/refresh-site`

Run this after Vantage's UI or schema changes. It re-extracts brand tokens (`content/brand.json` → `theme.ts`),
re-checks every selector in `content/site-map.json`, and updates `content/data-model.md` / `pipeline/db.ts`
so the queries keep matching what the site shows.

---

## Layout

```
.claude/commands/   video.md · ideas.md · auto.md · refresh-site.md
briefs/<id>/        brief.md · plan.json · queries.json · data.json · captures/ · script.json · status.json · UPLOAD_KIT.md
content/            site.md (facts, tone, ad wording) · brand.json · site-map.json · data-model.md · topics-used.json
ideas/backlog.json
pipeline/           config · types · db · vantage (Playwright session) · brief · run-queries · capture · props
                    ideas · build · studio · audio · providers/tts · steps/01–06 · tools/
src/compositions/   ShortVideo.tsx · scenes/ · components/ · brand/ (theme.ts generated) · short/ · fixtures/
setup/              SQL you run yourself (read-only role, test-account access)
```

## Publishing (YouTube)

```powershell
npm run publish -- <brief-id> --youtube --dry-run          # show what would be uploaded
npm run publish -- <brief-id> --youtube                    # upload as private
npm run publish -- <brief-id> --youtube --at="2026-12-07 09:00"   # scheduled (SLOT_TIMEZONE)
```

Uses `.auth/youtube-client.json` (Desktop OAuth client, Google Cloud project `vantageprep`); the first run opens the
browser once and saves `.auth/youtube-token.json`. Title/description/hashtags come from `script.json` captions; the
video is marked as synthetic media (AI voice). Results go to `briefs/<id>/published.json`. Until the project passes
YouTube's API audit, uploads may be forced to private: make them public in Studio.

---

## Rules the pipeline enforces

- **Accuracy**: every number, name and claim must come from a recorded query, a capture or `content/site.md`, with provenance.
- **Frequency wording**: "top by frequency" or "most frequently reported". Never "asked X% of the time". Data sources are never named on screen.
- **Privacy**: only non-personal tables are queried. Captures use the test account with personal UI hidden and leak-checked.
- **Read-only**: the Vantage repo and database are never modified.
- **Disclosure**: the voice is synthetic. The upload-kit checklist covers each platform's AI or synthetic-content label.
