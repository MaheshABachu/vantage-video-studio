/**
 * Step 06 — upload kit. Writes UPLOAD_KIT.md next to the brief: file path, per-platform captions,
 * YouTube title/description, hashtags, a suggested posting slot, and the disclosure checklist.
 */
import fs from "node:fs";
import path from "node:path";
import { briefPaths, markStep, readJson } from "../brief";
import { env, paths } from "../config";
import { VideoScript } from "../types";

/** Slot times already suggested in other briefs' kits (so a batch spreads across slots). */
function takenSlots(except: string): Set<string> {
  const taken = new Set<string>();
  if (!fs.existsSync(paths.briefs)) return taken;
  for (const id of fs.readdirSync(paths.briefs)) {
    if (id === except) continue;
    const kit = paths.brief(id).uploadKit;
    if (!fs.existsSync(kit)) continue;
    const m = fs.readFileSync(kit, "utf8").match(/<!-- slot: (.+?) -->/);
    if (m) taken.add(m[1]);
  }
  return taken;
}

/** Wall-clock parts of a Date in a time zone. */
function zoned(d: Date, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour === "24" ? "00" : parts.hour}:${parts.minute}` };
}

/** Next free SLOT_TIMES slot (in SLOT_TIMEZONE) after now, skipping slots other kits already use. */
export function nextSlot(briefId: string, now = new Date()): string {
  const taken = takenSlots(briefId);
  const { date: today, time: nowTime } = zoned(now, env.SLOT_TIMEZONE);
  for (let day = 0; day < 30; day++) {
    const d = zoned(new Date(now.getTime() + day * 86_400_000), env.SLOT_TIMEZONE).date;
    for (const t of [...env.SLOT_TIMES].sort()) {
      if (d === today && t <= nowTime) continue;
      const slot = `${d} ${t}`;
      if (!taken.has(slot)) return slot;
    }
  }
  return `${today} ${env.SLOT_TIMES[0]}`;
}

export function uploadKit(briefId: string) {
  const p = briefPaths(briefId);
  const script = readJson(p.script, VideoScript);
  const mp4 = path.join(p.build, "final.mp4");
  if (!fs.existsSync(mp4)) throw new Error("build/final.mp4 missing — run 05-render");
  const renderMeta = JSON.parse(fs.readFileSync(path.join(p.build, "render.json"), "utf8")) as { durationSec: number };
  const existing = fs.existsSync(p.uploadKit) ? fs.readFileSync(p.uploadKit, "utf8").match(/<!-- slot: (.+?) -->/)?.[1] : undefined;
  const slot = existing ?? nextSlot(briefId);
  const tags = script.hashtags.join(" ");
  const block = (s: string) => "```\n" + s.trim() + "\n```";

  const md = `# Upload kit — ${script.title}

<!-- slot: ${slot} -->

| | |
|---|---|
| **File** | \`${path.relative(paths.root, mp4).split(path.sep).join("/")}\` |
| **Length** | ${renderMeta.durationSec.toFixed(1)}s · 1080×1920 · H.264/AAC |
| **Suggested slot** | ${slot} (${env.SLOT_TIMEZONE}) |
| **Brief** | \`briefs/${briefId}\` |

## TikTok

${block(`${script.captions.tiktok}\n\n${tags}`)}

## Instagram Reels

${block(`${script.captions.instagram}\n\n${tags}`)}

## YouTube Shorts

**Title**

${block(script.captions.youtubeTitle.includes("#Shorts") ? script.captions.youtubeTitle : `${script.captions.youtubeTitle} #Shorts`)}

**Description**

${block(`${script.captions.youtubeDescription}\n\n${tags}`)}

## Hashtags

${block(tags)}

## Checklist

- [ ] Watched the whole video once with sound (numbers on screen match the narration)
- [ ] TikTok: turn on **"AI-generated content"** (the voice is synthetic)
- [ ] YouTube: answer **Yes** to "altered or synthetic content" (synthetic voice)
- [ ] Instagram: add the **"AI info"** label if prompted
- [ ] Scheduled in Buffer for ${slot}
- [ ] After posting: set \`"status": "posted"\` in \`status.json\`
`;
  fs.writeFileSync(p.uploadKit, md);
  markStep(briefId, "06-upload-kit");
  console.log(`UPLOAD_KIT.md (slot ${slot})`);
}
