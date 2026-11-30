/**
 * Generate docs/pitch-deck.pdf (16:9, 30pt bullets, strict overflow) from docs/pitch-deck.md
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

/** 16:9 slide at 100 DPI (13.333in × 7.5in) */
const DPI = 100;
const SLIDE_W = Math.round(13.333 * DPI);
const SLIDE_H = Math.round(7.5 * DPI);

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
    let calloutDraft = null;

    for (const line of lines) {
      const t = line.trim();
      if (!t || t === "---") continue;
      if (t.startsWith("## ")) {
        headline = t.slice(3).trim();
        continue;
      }
      if (t === ":::callout") {
        calloutDraft = { kind: "stat", lines: [] };
        continue;
      }
      if (t === ":::safety") {
        calloutDraft = { kind: "safety", lines: [] };
        continue;
      }
      if (t === ":::") {
        if (calloutDraft) callout = calloutDraft;
        calloutDraft = null;
        continue;
      }
      if (calloutDraft && !t.startsWith("-")) {
        calloutDraft.lines.push(t);
        continue;
      }
      if (t.startsWith("- ")) bullets.push(t.slice(2).trim());
    }

    if (!headline) headline = `Slide ${idx + 1}`;
    return { headline, bullets, callout };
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
          ? `<div class="callout callout-safety">
        <div class="callout-big callout-safety-big">${inlineFormat(s.callout.lines[0] ?? "Stop")}</div>
        <div class="callout-sub">${inlineFormat(s.callout.lines.slice(1).join(" · "))}</div>
      </div>`
          : `<div class="callout callout-stat">
        <div class="callout-big">${inlineFormat(s.callout.lines[0] ?? "")}</div>
        <div class="callout-sub">${inlineFormat(s.callout.lines.slice(1).join(" · "))}</div>
      </div>`
        : "";

      const bulletsHtml = `<ul>${s.bullets.map((b) => `<li>${inlineFormat(b)}</li>`).join("")}</ul>`;

      return `
    <section class="slide" data-slide="${i + 1}">
      <div class="slide-inner">
        <div class="content-stack" data-content-stack>
          <h1>${inlineFormat(s.headline)}</h1>
          ${calloutHtml}
          <div class="body">${bulletsHtml}</div>
        </div>
        <footer class="slide-footer">Sahara · सहारा · Build for Bharat</footer>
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
      page-break-after: always; position: relative;
    }
    .slide-inner {
      height: 7.5in; padding: 0.38in 0.58in 0.32in;
      display: flex; flex-direction: column;
    }
    .content-stack {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 0.1in;
      overflow: visible;
    }
    h1 {
      font-size: 44pt; font-weight: 700; line-height: 1.14;
      color: #0D7C66; flex-shrink: 0;
    }
    .callout {
      flex-shrink: 0;
      padding: 0.1in 0.2in;
      border-radius: 6px;
      margin: 0.02in 0 0.06in;
    }
    .callout-stat {
      background: rgba(13, 124, 102, 0.14);
      border-left: 8px solid #0D7C66;
    }
    .callout-safety {
      background: rgba(198, 40, 40, 0.1);
      border-left: 8px solid #C62828;
    }
    .callout-big {
      font-size: 56pt; font-weight: 800; line-height: 1.05;
      color: #0D7C66;
    }
    .callout-safety-big { color: #C62828; font-size: 44pt; }
    .callout-sub {
      font-size: 24pt; color: #5C4A3A; margin-top: 0.04in; line-height: 1.2;
    }
    .body { flex-shrink: 0; overflow: visible; }
    ul { list-style: disc; padding-left: 0.36in; }
    li {
      font-size: 30pt; line-height: 1.18; margin: 0.045in 0;
      color: #2A2118;
    }
    .slide-footer {
      flex-shrink: 0;
      font-size: 15pt; color: #8A7968;
      padding-top: 0.1in;
      border-top: 1px solid #E8D8C4;
    }
  </style></head><body>${pages}</body></html>`;
}

function countDeckWords(slides) {
  let n = 0;
  for (const s of slides) {
    n += s.headline.split(/\s+/).filter(Boolean).length;
    for (const b of s.bullets) n += b.split(/\s+/).filter(Boolean).length;
    if (s.callout) {
      for (const l of s.callout.lines) n += l.split(/\s+/).filter(Boolean).length;
    }
  }
  return n;
}

async function assertNoClip(page) {
  const issues = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll(".slide").forEach((slide) => {
      const n = slide.getAttribute("data-slide");
      const footer = slide.querySelector(".slide-footer");
      if (!footer) return;
      const ceiling = footer.getBoundingClientRect().top - 4;
      const stack = slide.querySelector("[data-content-stack]");
      if (!stack) return;
      const stackRect = stack.getBoundingClientRect();
      if (stack.scrollHeight > stack.clientHeight + 2) {
        out.push({ slide: n, type: "stack-scroll", scroll: stack.scrollHeight, client: stack.clientHeight });
      }
      stack.querySelectorAll("h1, .callout, li").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom > ceiling) {
          out.push({
            slide: n,
            type: el.tagName + (el.className ? `.${el.className.split(" ")[0]}` : ""),
            bottom: Math.round(r.bottom),
            ceiling: Math.round(ceiling),
          });
        }
      });
    });
    return out;
  });
  return issues;
}

async function main() {
  const md = fs.readFileSync(MD, "utf8");
  const slides = parseSlides(md);
  if (slides.length > 20) throw new Error(`Too many slides: ${slides.length}`);

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const hw = s.headline.split(/\s+/).length;
    if (hw > 14) throw new Error(`Slide ${i + 1}: headline too long (${hw} words)`);
    if (s.bullets.length < 2 || s.bullets.length > 4) {
      throw new Error(`Slide ${i + 1}: need 2–4 bullets, got ${s.bullets.length}`);
    }
    for (const b of s.bullets) {
      const w = b.split(/\s+/).filter(Boolean).length;
      if (w > 14) throw new Error(`Slide ${i + 1}: bullet too long (${w} words): ${b}`);
    }
  }

  const html = buildHtml(slides);
  fs.mkdirSync(SLIDE_DIR, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: SLIDE_W, height: SLIDE_H });
  await page.setContent(html, { waitUntil: "networkidle" });

  let issues = await assertNoClip(page);
  if (issues.length) {
    console.error("LAYOUT_CLIP:", JSON.stringify(issues, null, 2));
    await browser.close();
    process.exit(1);
  }

  const slidePngs = [];
  for (let i = 0; i < slides.length; i++) {
    const loc = page.locator(`.slide[data-slide="${i + 1}"]`);
    const file = path.join(SLIDE_DIR, `slide-${String(i + 1).padStart(2, "0")}.png`);
    await loc.screenshot({ path: file, scale: "css" });
    slidePngs.push(file);
  }

  issues = await assertNoClip(page);
  if (issues.length) {
    console.error("LAYOUT_CLIP_AFTER_PNG:", JSON.stringify(issues, null, 2));
    await browser.close();
    process.exit(1);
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
  const thumbW = Math.round(SLIDE_W / 4);
  const thumbH = Math.round(SLIDE_H / 4);
  const sheetW = cols * thumbW;
  const sheetH = rows * thumbH + 48;
  const sheetHtml = `<!DOCTYPE html><html><body style="margin:0;background:#222;">
  <div style="font:18px sans-serif;color:#fff;padding:10px 14px;">Sahara pitch · ${slides.length} slides @ ${DPI}dpi</div>
  <div style="display:grid;grid-template-columns:repeat(${cols},${thumbW}px);gap:6px;padding:6px;">
  ${slidePngs
    .map(
      (p, i) =>
        `<div><img src="file://${p}" width="${thumbW}" height="${thumbH}" style="object-fit:contain;border:1px solid #444;background:#FAF6F1"/><div style="color:#aaa;font:12px sans-serif;text-align:center">${i + 1}</div></div>`,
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
    console.log(execSync(`pdfinfo "${OUT}" | grep Pages`).toString().trim());
    console.log("pdftotext words:", execSync("wc -w < /tmp/pitch-verify.txt").toString().trim());
  } catch {
    console.warn("pdftotext/pdfinfo skipped");
  }

  const words = countDeckWords(slides);
  console.log("wrote", OUT);
  console.log("wrote", ART_PDF);
  console.log("wrote", ART_SHEET);
  console.log("slides:", slides.length, "deck_words:", words);
  console.log("slide_png_100dpi:", SLIDE_DIR);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});