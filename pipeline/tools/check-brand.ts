/**
 * Cross-checks content/brand.json against the LIVE site (both themes):
 * CSS custom properties on :root plus computed styles of key elements.
 *
 *   npx tsx pipeline/tools/check-brand.ts
 *
 * Exit code 1 if any token differs. Part of /refresh-site.
 */
import fs from "node:fs";
import { paths } from "../config";
import { openSession, type Theme } from "../vantage";

const brand = JSON.parse(fs.readFileSync(paths.brandJson, "utf8"));

const VAR_MAP: Record<string, string> = {
  bg: "--bg",
  bgElevated: "--bg-elevated",
  surface: "--surface",
  surface2: "--surface-2",
  border: "--border",
  borderStrong: "--border-strong",
  text: "--text",
  textDim: "--text-dim",
  textFaint: "--text-faint",
  accent: "--accent",
  accentStrong: "--accent-strong",
  accentContrast: "--accent-contrast",
  green: "--green",
  amber: "--amber",
  red: "--red",
};

const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, "");

async function checkTheme(theme: Theme) {
  const s = await openSession({ theme, scale: 1 });
  const problems: string[] = [];
  try {
    const p = s.page;
    await p.locator(".featured-companies__tile").first().waitFor();
    const live = await p.evaluate((names: string[]) => {
      const cs = getComputedStyle(document.documentElement);
      const vars = Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(n)]));
      const hues = Object.fromEntries(
        ["cobalt", "violet", "teal", "rose", "sky", "olive", "orange", "plum"].map((h) => [h, cs.getPropertyValue(`--hue-${h}`)]),
      );
      const style = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const c = getComputedStyle(el);
        return { font: c.fontFamily, weight: c.fontWeight, size: c.fontSize, radius: c.borderRadius, bg: c.backgroundColor, color: c.color };
      };
      return {
        vars,
        hues,
        body: style("body"),
        h1: style("h1"),
        tile: style(".featured-companies__tile"),
        tab: style(".tab-bar__tab"),
      };
    }, Object.values(VAR_MAP));

    const expected = brand.themes[theme];
    for (const [key, cssVar] of Object.entries(VAR_MAP)) {
      if (norm(live.vars[cssVar]) !== norm(expected[key])) {
        problems.push(`${theme} ${key} (${cssVar}): brand.json ${expected[key]} ≠ live ${live.vars[cssVar]}`);
      }
    }
    for (const [hue, val] of Object.entries(live.hues)) {
      if (norm(val as string) !== norm(expected.hues[hue])) problems.push(`${theme} hue ${hue}: ${expected.hues[hue]} ≠ live ${val}`);
    }
    if (!live.body?.font.includes(brand.fonts.ui.family)) problems.push(`${theme} body font: live ${live.body?.font}`);
    if (live.tile && live.tile.radius !== `${brand.radius.lg}px`) problems.push(`${theme} card radius: live ${live.tile.radius}`);
    console.log(`[${theme}] body ${live.body?.font} | h1 ${live.h1?.weight} ${live.h1?.size} | tab ${live.tab?.weight} ${live.tab?.size} | card radius ${live.tile?.radius}`);
  } finally {
    await s.close();
  }
  return problems;
}

(async () => {
  const problems = [...(await checkTheme("light")), ...(await checkTheme("dark"))];
  if (problems.length) {
    console.error(`\n${problems.length} mismatch(es):\n- ` + problems.join("\n- "));
    process.exit(1);
  }
  console.log("\nbrand.json matches the live site (all color tokens, hues, font, card radius, both themes).");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
