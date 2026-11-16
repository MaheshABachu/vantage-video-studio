/** Dev tool for /refresh-site: prints interactive landmarks of the current page. */
import type { Page } from "playwright";

export async function dumpLandmarks(page: Page) {
  return page.evaluate(() => {
    const vis = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const txt = (el: Element) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const out: string[] = [];
    document.querySelectorAll("[data-tour]").forEach((el) => vis(el) && out.push(`data-tour=${el.getAttribute("data-tour")} <${el.tagName.toLowerCase()} class="${el.className}">`));
    document.querySelectorAll('[role="tab"], .tab-bar__tab').forEach((el) => vis(el) && out.push(`tab: "${txt(el)}" aria-selected=${el.getAttribute("aria-selected")}`));
    document.querySelectorAll("button, a[href]").forEach((el) => {
      if (!vis(el)) return;
      const label = el.getAttribute("aria-label");
      out.push(`${el.tagName.toLowerCase()}: "${label || txt(el)}" .${String((el as HTMLElement).className).split(" ")[0]}`);
    });
    document.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!vis(el)) return;
      const e = el as HTMLInputElement;
      out.push(`${el.tagName.toLowerCase()}[type=${e.type}] name=${e.name} placeholder="${e.placeholder || ""}" aria-label="${el.getAttribute("aria-label") || ""}" .${String(e.className).split(" ")[0]}`);
    });
    document.querySelectorAll("h1,h2,h3").forEach((el) => vis(el) && out.push(`${el.tagName.toLowerCase()}: "${txt(el)}"`));
    return [...new Set(out)];
  });
}
