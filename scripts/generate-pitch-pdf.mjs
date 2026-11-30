/**
 * Generate docs/pitch-deck.pdf (16:9, selectable text, 30pt+ body) from docs/pitch-deck.md
 * Usage: node scripts/generate-pitch-pdf.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(ROOT, "..");
const MD = path.join(REPO, "docs/pitch-deck.md");
const OUT = path.join(REPO, "docs/pitch-deck.pdf");
const ART = "/opt/cursor/artifacts/pitch-deck.pdf";

function parseSlides(md) {
  const parts = md.split(/^# Slide \d+ —/m).slice(1);
  return parts.map((block) => {
    const lines = block.trim().split("\n");
    const title = lines[0]?.trim() ?? "Sahara";
    const body = lines.slice(1).join("\n").trim();
    return { title, body };
  });
}

function mdToHtml(text) {
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/^- (.+)$/gm, "<li>$1</li>");

  html = html.replace(/(<li>[\s\S]*?<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);
  html = html.replace(/^([^<\n\-|].+)$/gm, "<p>$1</p>");
  return html;
}

function buildHtml(slides) {
  const pages = slides
    .map(
      (s) => `
    <section class="slide">
      <h1>${s.title.replace(/&/g, "&amp;")}</h1>
      <div class="body">${mdToHtml(s.body)}</div>
      <footer>Sahara · Build for Bharat</footer>
    </section>`,
    )
    .join("");

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/>
  <style>
    @page { size: 13.333in 7.5in; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; color: #2A2118; }
    .slide {
      width: 13.333in; height: 7.5in; padding: 0.42in 0.6in 0.35in;
      page-break-after: always; background: #FAF6F1;
      display: flex; flex-direction: column;
    }
    h1 { font-size: 44pt; color: #0D7C66; margin: 0 0 0.18in; line-height: 1.15; font-weight: 700; }
    .body {
      flex: 1; font-size: 30pt; line-height: 1.28; max-width: 12in;
    }
    .body p { margin: 0.08in 0; }
    .body ul { margin: 0.06in 0 0.06in 0.2in; padding-left: 0.35in; }
    .body li { margin: 0.05in 0; }
    footer { font-size: 18pt; color: #8A7968; margin-top: auto; }
  </style></head><body>${pages}</body></html>`;
}

async function main() {
  const md = fs.readFileSync(MD, "utf8");
  const slides = parseSlides(md);
  if (slides.length > 20) {
    throw new Error(`Too many slides: ${slides.length} (max 20)`);
  }
  const html = buildHtml(slides);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.pdf({
    path: OUT,
    width: "13.333in",
    height: "7.5in",
    printBackground: true,
    preferCSSPageSize: true,
  });
  await browser.close();
  fs.mkdirSync(path.dirname(ART), { recursive: true });
  fs.copyFileSync(OUT, ART);
  const words = md
    .split(/^# Slide \d+ —/m)
    .slice(1)
    .join(" ")
  .replace(/[#*|\-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  console.log("wrote", OUT, "and", ART, "slides:", slides.length, "approx_words:", words);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});