/**
 * Logged-in Playwright session for the Vantage test account.
 *
 * - Reuses the saved storageState (.auth/vantage.json, gitignored).
 * - Re-logs in automatically when the session has expired.
 * - Forces the requested theme and suppresses the one-time onboarding UI
 *   (alerts intake, driver.js tour) so captures are deterministic.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { env, paths, requireEnv } from "./config";

export type Theme = "light" | "dark";

export interface SessionOptions {
  theme?: Theme;
  viewport?: { w: number; h: number };
  /** Device scale factor; 2 gives crisp zooms in 1080p video. */
  scale?: number;
  headless?: boolean;
}

/** Selector for an element that only exists once signed in. */
export const SIGNED_IN = '[data-tour="tabs"]';

export async function openSession(opts: SessionOptions = {}) {
  const { theme = "dark", viewport = { w: 1440, h: 900 }, scale = 2, headless = true } = opts;
  const browser = await chromium.launch({ headless });
  const hasState = fs.existsSync(paths.authState);

  const makeContext = (useState: boolean) =>
    browser.newContext({
      viewport: { width: viewport.w, height: viewport.h },
      deviceScaleFactor: scale,
      colorScheme: theme,
      reducedMotion: "reduce",
      storageState: useState ? paths.authState : undefined,
    });

  let context = await makeContext(hasState);
  await prepareContext(context, theme);
  let page = await context.newPage();

  if (!(await isSignedIn(page))) {
    await context.close();
    context = await makeContext(false);
    await prepareContext(context, theme);
    page = await context.newPage();
    await login(page);
    fs.mkdirSync(path.dirname(paths.authState), { recursive: true });
    await context.storageState({ path: paths.authState });
  }

  await dismissOnboarding(page);
  return { browser, context, page, close: () => browser.close() } satisfies {
    browser: Browser;
    context: BrowserContext;
    page: Page;
    close: () => Promise<void>;
  };
}

async function prepareContext(context: BrowserContext, theme: Theme) {
  // tsx/esbuild (keepNames) wraps functions passed to page.evaluate in __name(); define it in the page.
  await context.addInitScript({ content: "window.__name = (f) => f;" });
  await context.addInitScript((t: string) => {
    try {
      localStorage.setItem("vantage-theme", t);
      // Mark the tour as done for whoever signs in (key is per user id).
      const origGet = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key: string) {
        if (typeof key === "string" && key.startsWith("vantage-onboarded:")) return "1";
        return origGet.call(this, key);
      };
    } catch {
      /* storage unavailable */
    }
  }, theme);
}

async function isSignedIn(page: Page): Promise<boolean> {
  await page.goto(env.VANTAGE_URL, { waitUntil: "domcontentloaded" });
  try {
    await page.locator(SIGNED_IN).first().waitFor({ state: "visible", timeout: 12_000 });
    return true;
  } catch {
    return false;
  }
}

async function login(page: Page) {
  const { TEST_ACCOUNT_EMAIL, TEST_ACCOUNT_PASSWORD } = requireEnv("TEST_ACCOUNT_EMAIL", "TEST_ACCOUNT_PASSWORD");
  await page.goto(env.VANTAGE_URL, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Sign in", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="email"]').fill(TEST_ACCOUNT_EMAIL);
  await dialog.locator('input[type="password"]').fill(TEST_ACCOUNT_PASSWORD);
  await dialog.locator('button[type="submit"]').click();
  try {
    await page.locator(SIGNED_IN).first().waitFor({ state: "visible", timeout: 30_000 });
  } catch {
    const paywall = await page.getByText(/subscribe|choose a plan|trial has ended/i).first().isVisible().catch(() => false);
    throw new Error(
      paywall
        ? "Signed in but hit the paywall — run setup/02-test-account-access.sql for the test account."
        : "Login failed — check TEST_ACCOUNT_EMAIL / TEST_ACCOUNT_PASSWORD in .env.",
    );
  }
}

export type HideRule = { selector: string; mode: "remove" | "blank" };

/** site-map.json personalInfo.alwaysHide: elements that show per-user state. */
export function personalHideRules(): HideRule[] {
  const siteMap = JSON.parse(fs.readFileSync(paths.siteMap, "utf8"));
  return siteMap.personalInfo.alwaysHide;
}

export function hideCss(rules: HideRule[]): string {
  return rules
    .map(({ selector, mode }) =>
      mode === "remove" ? `${selector} { display: none !important; }` : `${selector} { visibility: hidden !important; }`,
    )
    .join("\n");
}

/** Hides every personal element via CSS injection (call after navigation, before the shot). */
export async function hidePersonal(page: Page, extra: HideRule[] = []) {
  await page.addStyleTag({ content: hideCss([...personalHideRules(), ...extra]) });
}

/** Closes the alerts intake / driver.js tour if they show up anyway. */
export async function dismissOnboarding(page: Page) {
  for (let i = 0; i < 3; i++) {
    const skip = page.getByRole("button", { name: /^skip/i }).first();
    if (await skip.isVisible().catch(() => false)) {
      await skip.click();
      continue;
    }
    const tourClose = page.locator(".driver-popover-close-btn").first();
    if (await tourClose.isVisible().catch(() => false)) {
      await tourClose.click();
      continue;
    }
    break;
  }
}
