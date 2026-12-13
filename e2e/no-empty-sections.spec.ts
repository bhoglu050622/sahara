import { test, expect } from "./fixtures";
import { UI_LOCALE_COOKIE } from "../src/lib/i18n/types";

async function mainSectionsMissingBody(page: import("@playwright/test").Page): Promise<string[]> {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return ["no <main>"];

    const isVisible = (el: Element): boolean => {
      const node = el as HTMLElement;
      if (!node.offsetParent && node.tagName !== "BODY" && getComputedStyle(node).position !== "fixed") {
        if (getComputedStyle(node).display === "none") return false;
      }
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return false;
      const style = getComputedStyle(node);
      if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) return false;
      return true;
    };

    const sections = [...main.querySelectorAll("section")];
    const problems: string[] = [];

    for (const section of sections) {
      if (!isVisible(section)) continue;
      const id = section.id ? `#${section.id}` : section.className?.toString().slice(0, 40) || "section";
      const contentNodes = [...section.querySelectorAll("*")].filter((el) => {
        if (!isVisible(el)) return false;
        const tag = el.tagName;
        if (/^H[1-6]$/.test(tag)) return false;
        if (tag === "SCRIPT" || tag === "STYLE") return false;
        if (el.closest("[aria-hidden='true']")) return false;
        const text = (el as HTMLElement).innerText?.trim() ?? "";
        if (text.length > 0) return true;
        if (el.tagName === "IMG" && (el as HTMLImageElement).alt?.trim()) return true;
        if (el.tagName === "SVG" && el.querySelector("title")) return true;
        return false;
      });
      if (contentNodes.length === 0) problems.push(id);
    }
    return problems;
  });
}

test.describe("no empty landing sections", () => {
  for (const width of [390, 1440] as const) {
    test(`every main section has visible body at ${width}px`, async ({ page, baseURL }) => {
      const host = baseURL ? new URL(baseURL).hostname : "127.0.0.1";
      await page.context().addCookies([
        { name: UI_LOCALE_COOKIE, value: "hi", path: "/", domain: host },
      ]);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto("/", { waitUntil: "networkidle" });
      const empty = await mainSectionsMissingBody(page);
      expect(empty, empty.join(", ")).toEqual([]);
    });
  }
});