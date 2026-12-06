/**
 * Step 01 — validate a brief before anything is rendered.
 *
 *   npx tsx pipeline/steps/01-validate.ts <brief-id>
 *
 * Fails (exit 1) unless:
 *  - plan.json, data.json, script.json match their schemas
 *  - every sql fact's query + ranAt are copied exactly from queries.json, and its value appears in that result's rows
 *  - every capture fact's file exists (and its value appears in the capture's recorded text when there is one)
 *  - every site.md fact's value appears in content/site.md
 *  - every scene references facts / captures that exist
 *  - the narration is 75–150 words and opens with a hook scene
 *  - every number in the narration and on-screen text matches a fact value (rounding allowed)
 *  - no banned phrasing (frequency as probability, "Only on Vantage", data source names, hype)
 * On success the brief's status becomes "scripted".
 */
import fs from "node:fs";
import path from "node:path";
import { assertBrief, briefPaths, markError, markStep, readJson } from "../brief";
import { CaptureMeta } from "../capture";
import { paths } from "../config";
import { QueriesFile, type QueryRecord } from "../run-queries";
import { BriefPlan, DataFile, VideoScript, type Fact } from "../types";

export const MIN_WORDS = 75;
export const MAX_WORDS = 150;
/** Kokoro at speed 1.0 is roughly 2.6 words/second. */
const WORDS_PER_SEC = 2.6;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const isNumeric = (s: string) => /^-?\d+(\.\d+)?$/.test(s.trim());

/** Every scalar in the rows as a string; arrays also contribute their comma-joined form. */
function rowValues(rows: Record<string, unknown>[]): string[] {
  const out: string[] = [];
  const add = (v: unknown) => {
    if (v === null || v === undefined || typeof v === "boolean") return;
    if (Array.isArray(v)) {
      v.forEach(add);
      out.push(v.map(String).join(", "));
    } else if (typeof v === "object") {
      Object.values(v as object).forEach(add);
    } else out.push(String(v));
  };
  rows.forEach((r) => Object.values(r).forEach(add));
  return out;
}

function valueMatches(value: string | number, candidates: string[]): boolean {
  const v = String(value);
  if (isNumeric(v)) return candidates.some((c) => isNumeric(c) && Number(c) === Number(v));
  const nv = norm(v);
  return candidates.some((c) => norm(c) === nv);
}

/* ---------------------------------------------------------------- numbers in text */

const ONES: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/**
 * Numbers mentioned in text: digits (1,234 / 78.6 / 100%) and spelled-out numbers from "two" up
 * ("forty-two", "three hundred seventy"). "one" is skipped: it's usually a pronoun ("One place.").
 */
export function numbersIn(text: string): { raw: string; value: number }[] {
  const found: { raw: string; value: number }[] = [];
  for (const m of text.matchAll(/(?<![\w.])\d[\d,]*(?:\.\d+)?/g)) {
    found.push({ raw: m[0], value: Number(m[0].replace(/,/g, "")) });
  }
  const words = text.toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) ?? [];
  for (let i = 0; i < words.length; i++) {
    const parts = words[i].split("-");
    let val: number | null = null;
    let raw = words[i];
    if (parts.length === 2 && TENS[parts[0]] && (ONES[parts[1]] || parts[1] === "one")) val = TENS[parts[0]] + (ONES[parts[1]] ?? 1);
    else if (TENS[words[i]] && (ONES[words[i + 1]] < 10 || words[i + 1] === "one")) {
      // "twenty one" (space instead of hyphen) is one number when spoken.
      val = TENS[words[i]] + (ONES[words[i + 1]] ?? 1);
      raw += ` ${words[i + 1]}`;
      i++;
    } else if (TENS[words[i]]) val = TENS[words[i]];
    else if (ONES[words[i]]) val = ONES[words[i]];
    if (val === null) continue;
    if (words[i + 1] === "hundred") {
      val *= 100;
      raw += " hundred";
      i++;
    }
    found.push({ raw, value: val });
  }
  return found;
}

function numberAllowed(n: number, allowed: number[]): boolean {
  return allowed.some((f) => f === n || Math.round(f) === n || Number(f.toFixed(1)) === n);
}

const BANNED: { re: RegExp; why: string }[] = [
  { re: /\d+(\.\d+)?\s*(%|percent)\s+of\s+(the\s+)?(time|interviews|candidates)/i, why: "frequency is a relative score, not a probability — say 'top by frequency'" },
  { re: /\basks?\b[^.!?]{0,40}\d+(\.\d+)?\s*(%|percent)/i, why: "frequency is not 'how often X asks it' — say 'most frequently reported'" },
  { re: /only on vantage/i, why: "'Only on Vantage' is not literally true (site.md)" },
  { re: /liquidslr|jobright|speedyapply|simplifyjobs|leetcode-company-wise/i, why: "don't name data sources on screen or in narration (site.md)" },
  { re: /guarantee|secret hack|scam/i, why: "tone rules in site.md (no hype, respectful of LeetCode)" },
];

/* ---------------------------------------------------------------- main */

export function validate(briefId: string): { errors: string[]; warnings: string[]; summary: string[] } {
  const p = briefPaths(briefId);
  const errors: string[] = [];
  const warnings: string[] = [];
  const summary: string[] = [];

  const load = <T>(fn: () => T): T | null => {
    try {
      return fn();
    } catch (e) {
      errors.push((e as Error).message);
      return null;
    }
  };
  const plan = load(() => readJson(p.plan, BriefPlan));
  const data = load(() => readJson(p.data, DataFile));
  const script = load(() => readJson(p.script, VideoScript));
  const queries = fs.existsSync(p.queries) ? load(() => readJson(p.queries, QueriesFile)) : null;
  if (!plan || !data || !script) return { errors, warnings, summary };

  const siteMd = fs.readFileSync(paths.siteMd, "utf8");
  const records: QueryRecord[] = queries ? Object.values(queries.results) : [];

  const captureMeta = (id: string) => {
    const f = path.join(p.captures, `${id}.json`);
    return fs.existsSync(f) ? load(() => readJson(f, CaptureMeta)) : null;
  };

  // ---- facts
  const facts = new Map<string, Fact>();
  for (const f of data.facts) {
    if (facts.has(f.id)) errors.push(`data.json: duplicate fact id "${f.id}"`);
    facts.set(f.id, f);
    const where = `fact "${f.id}"`;
    if (f.source.kind === "sql") {
      const src = f.source;
      const rec = records.find((r) => r.provenance === src.query);
      if (!rec) {
        errors.push(`${where}: source.query doesn't match any queries.json result — copy "provenance" exactly`);
        continue;
      }
      if (rec.ranAt !== src.ranAt) errors.push(`${where}: source.ranAt ${src.ranAt} ≠ queries.json ranAt ${rec.ranAt}`);
      if (!valueMatches(f.value, rowValues(rec.rows))) errors.push(`${where}: value ${JSON.stringify(f.value)} not found in its query's rows`);
    } else if (f.source.kind === "capture") {
      const file = path.join(p.dir, f.source.file);
      if (!fs.existsSync(file)) {
        errors.push(`${where}: capture file ${f.source.file} doesn't exist`);
        continue;
      }
      const meta = captureMeta(path.basename(file, path.extname(file)));
      if (meta) {
        const text = norm(meta.focus.map((x) => x.text).join("\n"));
        if (!text.includes(norm(String(f.value)))) errors.push(`${where}: value ${JSON.stringify(f.value)} not in ${f.source.file}'s recorded focus text`);
      } else {
        warnings.push(`${where}: ${f.source.file} has no recorded text (attached screenshot?) — value checked by eye only`);
      }
    } else if (!norm(siteMd).includes(norm(String(f.value)))) {
      errors.push(`${where}: value ${JSON.stringify(f.value)} doesn't appear in content/site.md`);
    }
  }
  if (data.notes.length) summary.push(`cross-check notes:\n${data.notes.map((n) => `  - ${n}`).join("\n")}`);

  // ---- scenes
  const planCaptures = new Set(plan.captures.map((c) => c.id));
  let maxRank = 0;
  script.scenes.forEach((sc, i) => {
    const where = `scene ${i} (${sc.type})`;
    if ("factIds" in sc) {
      for (const id of sc.factIds) if (!facts.has(id)) errors.push(`${where}: unknown fact "${id}"`);
    }
    if (sc.type === "rankedList") maxRank = Math.max(maxRank, sc.factIds.length);
    if (sc.type === "captureFocus") {
      const png = path.join(p.captures, `${sc.captureId}.png`);
      if (!fs.existsSync(png)) {
        errors.push(`${where}: captures/${sc.captureId}.png doesn't exist${planCaptures.has(sc.captureId) ? " — run capture.ts" : ""}`);
        return;
      }
      const meta = captureMeta(sc.captureId);
      if (meta && meta.theme !== script.theme) warnings.push(`${where}: capture is ${meta.theme} but the video theme is ${script.theme}`);
      if (sc.focusIndex !== undefined) {
        const f = meta?.focus[sc.focusIndex];
        if (!f) errors.push(`${where}: focusIndex ${sc.focusIndex} doesn't exist in captures/${sc.captureId}.json`);
        else if (!f.box) errors.push(`${where}: focus ${sc.focusIndex} ("${f.selector}") was not on screen when captured`);
      }
    }
    if (sc.type === "adCard") {
      if (!norm(siteMd).includes(norm(sc.headline))) errors.push(`${where}: headline isn't one of the ad wordings in site.md`);
      if (sc.subline && !norm(siteMd).includes(norm(sc.subline))) errors.push(`${where}: subline isn't in site.md`);
    }
  });
  if (script.scenes[0]?.type !== "hook") errors.push("scene 0 must be a hook");

  // ---- narration length
  script.sceneNarration.forEach((n, i) => {
    if (!n.trim() && script.scenes[i]?.type !== "adCard") errors.push(`sceneNarration[${i}] is empty`);
  });
  const words = script.sceneNarration.join(" ").split(/\s+/).filter(Boolean).length;
  if (words < MIN_WORDS || words > MAX_WORDS) errors.push(`narration is ${words} words; needs ${MIN_WORDS}–${MAX_WORDS}`);
  summary.push(`narration: ${words} words ≈ ${Math.round(words / WORDS_PER_SEC)}s of voice, ${script.scenes.length} scenes, theme ${script.theme}`);

  // ---- numbers + banned phrasing in everything the viewer sees or hears
  const allowed: number[] = [];
  for (const f of data.facts) {
    if (typeof f.value === "number") allowed.push(f.value);
    else for (const n of numbersIn(f.value)) allowed.push(n.value);
  }
  for (let r = 1; r <= maxRank; r++) allowed.push(r); // "number 3" in a ranked list

  const texts: { where: string; text: string }[] = [
    ...script.sceneNarration.map((t, i) => ({ where: `sceneNarration[${i}]`, text: t })),
    { where: "title", text: script.title },
    { where: "captions.tiktok", text: script.captions.tiktok },
    { where: "captions.instagram", text: script.captions.instagram },
    { where: "captions.youtubeTitle", text: script.captions.youtubeTitle },
    { where: "captions.youtubeDescription", text: script.captions.youtubeDescription },
  ];
  script.scenes.forEach((sc, i) => {
    if (sc.type === "hook") texts.push({ where: `scene ${i} hook text`, text: sc.text });
    if (sc.type === "captureFocus" && sc.caption) texts.push({ where: `scene ${i} caption`, text: sc.caption });
    if (sc.type === "rankedList") texts.push({ where: `scene ${i} title`, text: sc.title });
    if (sc.type === "priceCompare") {
      sc.labels.forEach((l, k) => texts.push({ where: `scene ${i} price label ${k}`, text: l }));
      if (sc.note) texts.push({ where: `scene ${i} price note`, text: sc.note });
    }
    if (sc.type === "adCard") texts.push({ where: `scene ${i} ad`, text: [sc.headline, sc.subline ?? ""].join(" ") });
    if (sc.type === "statCallout") {
      if (sc.labels && sc.labels.length !== sc.factIds.length) errors.push(`scene ${i} (statCallout): labels needs one entry per fact`);
      sc.factIds.forEach((id, k) => {
        const label = sc.labels?.[k] ?? facts.get(id)?.label;
        if (label) texts.push({ where: `scene ${i} stat label ${k}`, text: label });
      });
    }
  });

  for (const { where, text } of texts) {
    for (const n of numbersIn(text)) {
      if (!numberAllowed(n.value, allowed)) errors.push(`${where}: "${n.raw}" isn't backed by any fact value`);
    }
    for (const b of BANNED) {
      const m = text.match(b.re);
      if (m) errors.push(`${where}: "${m[0]}" — ${b.why}`);
    }
  }

  const unused = data.facts.filter((f) => !script.scenes.some((sc) => "factIds" in sc && sc.factIds.includes(f.id)));
  if (unused.length > 12) warnings.push(`${unused.length} facts aren't referenced by any scene (fine if narration uses them)`);

  return { errors, warnings, summary };
}

if (require.main === module) {
  const briefId = (() => {
    try {
      return assertBrief(process.argv[2]);
    } catch (e) {
      console.error((e as Error).message);
      process.exit(1);
    }
  })();
  const { errors, warnings, summary } = validate(briefId);
  summary.forEach((s) => console.log(s));
  warnings.forEach((w) => console.warn(`warn: ${w}`));
  if (errors.length) {
    console.error(`\n${errors.length} error(s):`);
    errors.forEach((e) => console.error(`  ✗ ${e}`));
    markError(briefId, `01-validate: ${errors.length} error(s)`);
    process.exit(1);
  }
  markStep(briefId, "01-validate", "scripted");
  console.log(`\n✓ ${briefId} is valid — status: scripted`);
}
