/**
 * Generate docs/pitch-deck.pdf (16:9, 30pt bullets, overflow-safe) from docs/pitch-deck.md
 * Usage: node scripts/generate-pitch-pdf.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { chromium } from "playwright";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(ROOT, "..");
const MD = path.join(REPO, "docs/pitch-deck.md");
const OUT = path.join(REPO, "docs/pitch-deck.pdf");
const ART_PDF = "/opt/cursor/artifacts/pitch-deck.pdf";
const ART_SHEET = "/opt/cursor/artifacts/deck-preview.png";
const SLIDE_DIR = path.join(REPO, "docs", ".deck-slides");

const SLIDE_W = 1920;
const SLIDE_H = 1080;

function parseSlides(md) {
  const chunks = md
    .split(/^# Slide \d+\s*$/m)
    .slice(1)
    .map((c) => c.trim())
    .filter(Boolean);

  return chunks.map((block, idx) => {
    const lines = block.split("\n");
    let headline = "";
    const bullets = [];
    let callout = null;
    let safety = false;

    for (const line of lines) {
      const t = line.trim();
      if (!t || t === "---") continue;
      if (t.startsWith("## ")) {
        headline = t.slice(3).trim();
        continue;
      }
      if (t === ":::callout") {
        callout = { kind: "stat", lines: [] };
        continue;
      }
      if (t === ":::safety") {
        safety = true;
        callout = { kind: "safety", lines: [] };
        continue;
      }
      if (t === ":::") {
        callout = null;
        continue;
      }
      if (callout && !t.startsWith("-")) {
        callout.lines.push(t);
        continue;
      }
      if (t.startsWith("- ")) bullets.push(t.slice(2).trim());
    }

    if (!headline) headline = `Slide ${idx + 1}`;
    return { headline, bullets, callout, safety };
  });
}

function inlineFormat(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function buildHtml(slides) {
  const pages = slides
    .map((s, i) => {
      const calloutHtml = s.callout
        ? s.callout.kind === "safety"
          ? `<div class="callout safety" aria-label="Safety">
        <span class="callout-big safety-big">${inlineFormat(s.callout.lines[0] ?? "Safety halt")}</span>
        <span class="callout-sub">${inlineFormat(s.callout.lines.slice(1).join(" · "))}</span>
      </div>`
          : `<div class="callout">
        <span class="callout-big">${inlineFormat(s.callout.lines[0] ?? "")}</span>
        <span class="callout-sub">${inlineFormat(s.callout.lines.slice(1).join(" · "))}</span>
      </div>`
        : "";

      const bulletsHtml = `<ul>${s.bullets.map((b) => `<li>${inlineFormat(b)}</li>`).join("")}</ul>`;

      return `
    <section class="slide${s.safety ? " is-safety" : ""}" data-slide="${i + 1}">
      <div class="slide-inner">
        <h1>${inlineFormat(s.headline)}</h1>
        ${calloutHtml}
        <div class="body">${bulletsHtml}</div>
        <footer>Sahara · सहारा · Build for Bharat</footer>
      </div>
    </section>`;
    })
    .join("");

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/>
  <style>
    @page { size: 13.333in 7.5in; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; color: #2A2118; background: #111; }
    .slide {
      width: 13.333in; height: 7.5in; background: #FAF6F1;
      page-break-after: always; overflow: hidden;
      position: relative;
    }
    .slide-inner {
      height: 100%; padding: 0.5in 0.65in 0.42in;
      display: flex; flex-direction: column;
      gap: 0.14in;
    }
    h1 {
      font-size: 48pt; font-weight: 700; line-height: 1.12;
      color: #0D7C66; flex-shrink: 0;
    }
    .callout {
      flex-shrink: 0;
      background: rgba(13, 124, 102, 0.1);
      border-left: 6px solid #0D7C66;
      padding: 0.12in 0.22in;
      border-radius: 4px;
    }
    .callout.safety {
      background: rgba(198, 40, 40, 0.08);
      border-left-color: #C62828;
    }
    .callout-big {
      display: block;
      font-size: 52pt; font-weight: 800; color: #0D7C66; line-height: 1.05;
    }
    .safety-big { color: #C62828; font-size: 40pt; }
    .callout-sub {
      display: block;
      font-size: 22pt; color: #5C4A3A; margin-top: 0.06in; line-height: 1.25;
    }
    .body {
      flex: 1 1 auto; min-height: 0; overflow: hidden;
    }
    ul { list-style: disc; padding-left: 0.38in; }
    li {
      font-size: 30pt; line-height: 1.22; margin: 0.07in 0;
      color: #2A2118;
    }
    footer {
      flex-shrink: 0;
      font-size: 16pt; color: #8A7968; padding-top: 0.08in;
    }
  </style></head><body>${pages}</body></html>`;
}

function countDeckWords(slides) {
  let n = 0;
  for (const s of slides) {
    n += s.headline.split(/\s+/).length;
    for (const b of s.bullets) n += b.split(/\s+/).filter(Boolean).length;
    if (s.callout) {
      for (const l of s.callout.lines) n += l.split(/\s+/).filter(Boolean).length;
    }
  }
  return n;
}

async function main() {
  const md = fs.readFileSync(MD, "utf8");
  const slides = parseSlides(md);
  if (slides.length > 20) throw new Error(`Too many slides: ${slides.length}`);

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    if (s.bullets.length < 2 || s.bullets.length > 6) {
      throw new Error(`Slide ${i + 1}: need 2–6 bullets, got ${s.bullets.length}`);
    }
    for (const b of s.bullets) {
      const w = b.split(/\s+/).length;
      if (w > 18) throw new Error(`Slide ${i + 1}: bullet too long (${w} words): ${b}`);
    }
  }

  const html = buildHtml(slides);
  fs.mkdirSync(SLIDE_DIR, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: SLIDE_W, height: SLIDE_H });
  await page.setContent(html, { waitUntil: "networkidle" });

  const overflows = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll(".slide").forEach((slide) => {
      const slideEl = slide;
      const n = slide.getAttribute("data-slide");
      const over = slideEl.scrollHeight > slideEl.clientHeight + 2;
      if (over) out.push({ slide: n });
    });
    return out;
  });

  if (overflows.length) {
    console.error("OVERFLOW:", JSON.stringify(overflows, null, 2));
    await browser.close();
    process.exit(1);
  }

  const slidePngs = [];
  for (let i = 0; i < slides.length; i++) {
    const loc = page.locator(`.slide[data-slide="${i + 1}"]`);
    const file = path.join(SLIDE_DIR, `slide-${String(i + 1).padStart(2, "0")}.png`);
    await loc.screenshot({ path: file });
    slidePngs.push(file);
  }

  await page.pdf({
    path: OUT,
    width: "13.333in",
    height: "7.5in",
    printBackground: true,
    preferCSSPageSize: true,
  });

  const cols = 4;
  const rows = Math.ceil(slides.length / cols);
  const thumbW = 480;
  const thumbH = 270;
  const sheetW = cols * thumbW;
  const sheetH = rows * thumbH + 60;
  const sheetHtml = `<!DOCTYPE html><html><body style="margin:0;background:#222;">
  <div style="font:20px sans-serif;color:#fff;padding:12px 16px;">Sahara pitch deck · ${slides.length} slides</div>
  <div style="display:grid;grid-template-columns:repeat(${cols},${thumbW}px);gap:8px;padding:8px;">
  ${slidePngs
    .map(
      (p, i) =>
        `<div><img src="file://${p}" width="${thumbW}" height="${thumbH}" style="object-fit:cover;border:1px solid #444"/><div style="color:#aaa;font:14px sans-serif;text-align:center">${i + 1}</div></div>`,
    )
    .join("")}
  </div></body></html>`;

  const sheetPage = await browser.newPage();
  await sheetPage.setViewportSize({ width: sheetW, height: sheetH });
  await sheetPage.setContent(sheetHtml, { waitUntil: "load" });
  fs.mkdirSync(path.dirname(ART_SHEET), { recursive: true });
  await sheetPage.screenshot({ path: ART_SHEET, fullPage: true });
  await browser.close();

  fs.mkdirSync(path.dirname(ART_PDF), { recursive: true });
  fs.copyFileSync(OUT, ART_PDF);

  try {
    execSync(`pdftotext "${OUT}" /tmp/pitch-verify.txt`);
    const pages = execSync(`pdfinfo "${OUT}" | grep Pages`).toString().trim();
    console.log(pages);
    console.log("pdftotext words:", execSync("wc -w < /tmp/pitch-verify.txt").toString().trim());
  } catch {
    console.warn("pdftotext/pdfinfo skipped");
  }

  const words = countDeckWords(slides);
  console.log("wrote", OUT);
  console.log("wrote", ART_PDF);
  console.log("wrote", ART_SHEET);
  console.log("slides:", slides.length, "deck_words:", words);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});