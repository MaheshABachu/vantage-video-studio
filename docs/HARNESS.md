# How the agent harness works

The studio has no LLM API calls. Claude Code is the only "model" in the loop, and this repo is the harness around
it: slash commands that define the workflow, deterministic TypeScript tools the agent calls, file-based state it
reads and writes, and validators that refuse bad output. The agent does the judgment work (angle, script, which
facts carry the story); the code does everything that has to be exact, safe or repeatable.

## 1. Workflows are prompts with contracts

`.claude/commands/*.md` are the entry points. Each one is a step list with non-negotiable rules at the top.

| Command | What the agent does | Hard stops |
|---|---|---|
| `/ideas [n]` | Pulls live signals (`pipeline/ideas.ts signals`), proposes ideas grounded in a real number, writes `ideas/backlog.json` | No repeats of used/rejected topics (`content/topics-used.json`) |
| `/video "<idea>"` | Plan → queries → captures → cross-check → facts → script → validate → ask "Render now?" | Validation must pass; never weaken a fact to pass |
| `/auto <n>` | Runs `/video` for the top `n` approved ideas without stopping, renders the batch, push-notifies a summary | Drops an idea (with a reason) instead of shipping one the data doesn't support |
| `/refresh-site` | Re-learns brand tokens, selectors and data model when the product changes | `check-brand.ts` must say the theme matches the live site |

User taste lives in `content/video-style.md` (dated rules from feedback such as "everything centered", "mention the
product only at the end"). `/video` reads it before writing a script, so feedback is applied once and then holds.

## 2. The agent writes intent; tools do the exact work

The agent never hand-computes a number or hand-writes a timestamp. It writes small JSON plans, and tools execute them.

```
plan.json ──run-queries.ts──▶ queries.json   (rows + exact SQL + ranAt, per query)
plan.json ──capture.ts──────▶ captures/*.png + *.json  (focus boxes + their visible text)
                  agent ────▶ data.json      (facts, each with provenance copied from the above)
                  agent ────▶ script.json    (scenes reference fact ids, never raw numbers)
script.json ──build.ts──────▶ build/final.mp4 + UPLOAD_KIT.md
```

Every artifact is a schema (`pipeline/types.ts`, zod). A malformed plan or script fails loudly before any work runs.

## 3. Guardrails are code, not instructions

Prompts say what to do; these make the wrong thing impossible or loud.

| Risk | Guardrail | Where |
|---|---|---|
| Hallucinated stats | Every number in narration, on-screen text and captions must match a fact value; facts need provenance that matches a recorded query, a capture's recorded text, or `content/site.md` verbatim | `pipeline/steps/01-validate.ts` |
| Misleading claims | Banned phrasing ("asked X% of the time", "Only on Vantage", naming the data source, hype words) | `01-validate.ts` `BANNED` |
| Writing to prod / reading user data | SQL allowlist: single `SELECT`, 8 non-personal tables, allowlisted functions only, no other schemas; then a Postgres role with `SELECT` on those tables only and `default_transaction_read_only`; each query runs in `BEGIN READ ONLY … ROLLBACK` with a timeout | `pipeline/db.ts`, `setup/01-readonly-role.sql` |
| Personal data in screenshots | Captures run on a test account, hide personal UI by selector, then scan for anything still visible and refuse to save | `pipeline/capture.ts`, `pipeline/vantage.ts` |
| Off-brand visuals | Theme generated from the product's design tokens, checked against the live site | `pipeline/tools/gen-theme.ts`, `check-brand.ts` |
| Silent caption drift | Whisper output is aligned to the script (Needleman–Wunsch); mismatches go to `transcript-check.txt` for review | `pipeline/steps/04-transcribe.ts` |
| Undisclosed AI voice | Upload kit checklist per platform; YouTube uploads set `containsSyntheticMedia` | `06-upload-kit.ts`, `pipeline/publish.ts` |

The validator and SQL guard are unit-tested (`tests/`), including the failure cases: an unbacked number, a
frequency described as a probability, a personal table hidden in a subquery, stacked statements, `pg_sleep`.

## 4. Resumable, cache-everything steps

`npm run build -- <id>` runs six steps; each writes its output to disk, records completion in `status.json`, and is
skipped next time unless its inputs changed or `--force` is given. TTS is cached per scene by a hash of its text, so
editing one line re-voices one clip. An agent can stop mid-run (or crash) and pick up where it left off, and a
human can step in at any file: edit `script.json`, re-run, and only the affected work happens again.

## 5. Human checkpoints where they matter

The harness is autonomous by default and stops only for decisions that are the human's:

- **"Render now?"** after a validated script (skipped by `/auto`).
- **Cross-check notes**: when a capture and the DB disagree (e.g. tie ordering), the DB wins, the note is recorded in
  `data.json`, and the user is told.
- **Publishing** is an explicit command; uploads default to private.

## 6. What I'd add next

- Pace scene animations from caption word timings instead of fixed fractions (the price scene uses fractions tuned to its standard line).
- A publish step for TikTok/Instagram through a scheduler API, called from `/auto`.
- Feed post performance back into `/ideas` ranking.
