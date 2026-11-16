/**
 * Saves reference captures of the live site to content/brand-refs/ (personal UI hidden).
 *   npx tsx pipeline/tools/brand-refs.ts
 * Part of /refresh-site. Used to eyeball the brand test sheet against the real product.
 */
import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { paths } from "../config";
import { openSession, type Theme } from "../vantage";

const siteMap = JSON.parse(fs.readFileSync(paths.siteMap, "utf8"));
const HIDE: { selector: string; mode: "remove" | "blank" }[] = siteMap.personalInfo.alwaysHide;
const OUT = path.join(paths.content, "brand-refs");

export async function hidePersonal(page: Page) {
  const css = HIDE.map(({ selector, mode }) =>
    mode === "remove" ? `${selector} { display: none !important; }` : `${selector} { visibility: hidden !important; }`,
  ).join("\n");
  await page.addStyleTag({ content: css });
}

interface Ref {
  file: string;
  theme: Theme;
  viewport: { w: number; h: number };
  scale: number;
  go: (p: Page) => Promise<void>;
}

const pickGoogle = async (p: Page) => {
  await p.locator(".featured-companies__tile", { hasText: "Google" }).first().click();
  await p.locator(".companies-board__questions .company-questions__row").first().waitFor();
};

const REFS: Ref[] = [
  { file: "home-dark.png", theme: "dark", viewport: { w: 1440, h: 900 }, scale: 1, go: async (p) => void (await p.locator('[data-tour="featured"]').waitFor()) },
  { file: "google-dark.png", theme: "dark", viewport: { w: 1440, h: 1400 }, scale: 1, go: pickGoogle },
  { file: "google-light.png", theme: "light", viewport: { w: 1440, h: 1400 }, scale: 1, go: pickGoogle },
  {
    file: "internships-dark.png",
    theme: "dark",
    viewport: { w: 1440, h: 900 },
    scale: 1,
    go: async (p) => {
      await p.getByRole("button", { name: "Internships", exact: true }).click();
      await p.locator('[data-tour="job-row"]').first().waitFor();
    },
  },
  { file: "google-mobile-dark.png", theme: "dark", viewport: { w: 430, h: 932 }, scale: 2, go: pickGoogle },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const ref of REFS) {
    const s = await openSession({ theme: ref.theme, viewport: ref.viewport, scale: ref.scale });
    try {
      await ref.go(s.page);
      await hidePersonal(s.page);
      await s.page.waitForTimeout(1200); // logos + chart animation settle
      await s.page.screenshot({ path: path.join(OUT, ref.file) });
      console.log(`saved content/brand-refs/${ref.file}`);
    } finally {
      await s.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
