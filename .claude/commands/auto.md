---
description: Turn the top N approved ideas into finished videos with no further input
argument-hint: "<n> [don't ask]"
---

Make **$ARGUMENTS** videos end to end. Parse the first token as `n`; if the arguments contain
"don't ask" / "dont ask" / "no questions", never stop for approval.

## Steps

1. `npx tsx pipeline/ideas.ts list --status=approved`. Take the first `n` approved ideas (backlog order).

2. If fewer than `n` are approved:
   - Normal mode: run the `/ideas` flow for the shortfall (+2 spare), show them, and ask the user to approve.
     Wait for the answer, then continue with the approved ones.
   - "don't ask" mode: run the `/ideas` flow for the shortfall, pick the strongest yourself
     (`npx tsx pipeline/ideas.ts set <n> approved`), and note which ones you picked in the final summary.

3. For each idea, run the full `/video` flow (`.claude/commands/video.md`, steps 1–9) using the idea's title +
   hook + sketches as the idea text — **without** stopping to ask "Render now?". Apply every rule in video.md
   (accuracy, provenance, privacy, validation must pass). Then `npx tsx pipeline/ideas.ts use <n|id> <brief-id>`.
   If one idea can't be made accurately (data doesn't support the hook, capture fails after fixes), mark it
   `rejected` with `ideas.ts edit <n> --hook="(dropped: <reason>)"`, say why in the summary, and move on.

4. Render everything at once: `npm run build -- --all-ready --no-open`.

5. Print a summary table: title · brief id · duration · `final.mp4` path · suggested slot (from each
   `UPLOAD_KIT.md`) · anything dropped or auto-approved. Then push-notify the user (PushNotification) with
   e.g. "/auto 2 done: 2 videos ready in briefs/ (Amazon riser 47s, Meta top 5 44s)".
