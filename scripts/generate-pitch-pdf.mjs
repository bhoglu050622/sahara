/**
 * Generate docs/pitch-deck.pdf (16:9 hackathon deck, 30pt body, images) from docs/pitch-deck.md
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
const ASSETS = path.join(REPO, "docs/.deck-assets");
const ART_PDF = "/opt/cursor/artifacts/pitch-deck.pdf";
const ART_SHEET = "/opt/cursor/artifacts/deck-preview.png";
const SLIDE_DIR = path.join(REPO, "docs", ".deck-slides");

const SLIDE_COUNT = 10;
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
    let shot = null;
    let shot2 = null;
    let shotDraft = null;
    let tableRows = null;
    let tableDraft = null;

    for (const line of lines) {
      const t = line.trim();
      if (!t || t === "---") continue;
      if (t.startsWith("## ")) {
        headline = t.slice(3).trim();
        continue;
      }
      if (t === ":::shot") {
        shotDraft = "shot";
        continue;
      }
      if (t === ":::shot2") {
        shotDraft = "shot2";
        continue;
      }
      if (t === ":::table") {
        tableDraft = [];
        continue;
      }
      if (shotDraft === "shot" && !t.startsWith(":::")) {
        shot = t.trim();
        shotDraft = null;
        continue;
      }
      if (shotDraft === "shot2" && !t.startsWith(":::")) {
        shot2 = t.trim();
        shotDraft = null;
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
        if (tableDraft) tableRows = tableDraft;
        tableDraft = null;
        continue;
      }
      if (tableDraft && t.startsWith("|")) {
        if (!t.includes("---")) tableDraft.push(t);
        continue;
      }
      if (calloutDraft && !t.startsWith("-")) {
        calloutDraft.lines.push(t);
        continue;
      }
      if (t.startsWith("- ")) bullets.push(t.slice(2).trim());
    }

    if (!headline) headline = `Slide ${idx + 1}`;
    return { headline, bullets, callout, shot, shot2, tableRows };
  });
}

function parseTable(rows) {
  if (!rows?.length) return { headers: [], body: [] };
  const split = (row) =>
    row
      .split("|")
      .map((c) => c.trim())
      .filter((_, i, a) => i > 0 && i < a.length - 1);
  const headers = split(rows[0]);
  const body = rows.slice(1).map(split);
  return { headers, body };
}

function assetDataUrl(filename) {
  if (!filename) return null;
  const file = path.join(ASSETS, filename);
  if (!fs.existsSync(file)) throw new Error(`Missing deck asset: ${file}`);
  const b64 = fs.readFileSync(file).toString("base64");
  return `data:image/png;base64,${b64}`;
}

function inlineFormat(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function frameImage(src, label) {
  if (!src) return "";
  return `<figure class="shot-frame" aria-label="${label}">
    <div class="browser-chrome"><span></span><span></span><span></span><small>${inlineFormat(label)}</small></div>
    <img src="${src}" alt="${inlineFormat(label)}" />
  </figure>`;
}

function buildHtml(slides) {
  const pages = slides
    .map((s, i) => {
      const hasMedia = !!(s.shot || s.shot2);
      const layoutClass = hasMedia ? "layout-split" : s.tableRows ? "layout-table" : "layout-stack";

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

      const bulletsHtml =
        s.bullets.length > 0 ? `<ul class="bullets">${s.bullets.map((b) => `<li>${inlineFormat(b)}</li>`).join("")}</ul>` : "";

      let tableHtml = "";
      if (s.tableRows) {
        const { body } = parseTable(s.tableRows);
        tableHtml = `<div class="dep-cards" data-dep-cards>${body
          .map(
            (row) => `<article class="dep-card">
          <h3 class="dep-provider">${inlineFormat(row[0] ?? "")}</h3>
          <p class="dep-line"><span>Cost</span> ${inlineFormat(row[1] ?? "")}</p>
          <p class="dep-line"><span>Risk</span> ${inlineFormat(row[2] ?? "")}</p>
          <p class="dep-line"><span>Fallback</span> ${inlineFormat(row[3] ?? "")}</p>
        </article>`,
          )
          .join("")}</div>`;
      }

      const shotSrc = assetDataUrl(s.shot);
      const shot2Src = assetDataUrl(s.shot2);
      const mediaHtml =
        hasMedia &&
        `<div class="media-col" data-media-col>
          ${frameImage(shotSrc, "Product screenshot")}
          ${shot2Src ? frameImage(shot2Src, "Product screenshot") : ""}
        </div>`;

      return `
    <section class="slide ${layoutClass}" data-slide="${i + 1}">
      <div class="slide-inner">
        <div class="content-stack" data-content-stack>
          <h1>${inlineFormat(s.headline)}</h1>
          ${calloutHtml}
          <div class="body">${bulletsHtml}${tableHtml}</div>
        </div>
        ${mediaHtml || ""}
        <footer class="slide-footer">Sahara · सहारा · Hackathon build</footer>
      </div>
    </section>`;
    })
    .join("");

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Mukta:wght@500;600;700;800&display=swap" rel="stylesheet"/>
  <style>
    @page { size: 13.333in 7.5in; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { margin: 0; font-family: "Inter", "Segoe UI", system-ui, sans-serif; color: #2A2118; background: #111; }
    .slide {
      width: 13.333in; height: 7.5in; background: #FAF6F1;
      page-break-after: always; position: relative;
    }
    .slide-inner {
      height: 7.5in; padding: 0.34in 0.48in 0.28in;
      display: flex; flex-direction: column;
    }
    .layout-split .slide-inner {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 0.88fr);
      grid-template-rows: minmax(0, 1fr) auto;
      column-gap: 0.24in;
      align-items: start;
    }
    .layout-split .content-stack { grid-column: 1; grid-row: 1; min-height: 0; }
    .layout-split .media-col { grid-column: 2; grid-row: 1; min-height: 0; }
    .layout-split .slide-footer { grid-column: 1 / -1; grid-row: 2; }
    .layout-table .slide-inner, .layout-stack .slide-inner {
      display: flex;
      flex-direction: column;
    }
    .content-stack {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 0.06in;
      overflow: visible;
    }
    h1 {
      font-family: "Mukta", "Inter", sans-serif;
      font-size: 44pt; font-weight: 700; line-height: 1.12;
      color: #0D7C66; flex-shrink: 0;
    }
    .callout {
      flex-shrink: 0;
      padding: 0.08in 0.16in;
      border-radius: 6px;
      margin: 0.02in 0 0.04in;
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
      font-family: "Mukta", sans-serif;
      font-size: 52pt; font-weight: 800; line-height: 1.05;
      color: #0D7C66;
    }
    .callout-safety-big { color: #C62828; font-size: 44pt; }
    .callout-sub {
      font-size: 22pt; color: #5C4A3A; margin-top: 0.03in; line-height: 1.18;
    }
    .body { flex-shrink: 0; overflow: visible; }
    .bullets { list-style: disc; padding-left: 0.32in; }
    .layout-split .bullets li { font-size: 24pt; line-height: 1.14; margin: 0.025in 0; }
    .layout-stack .bullets li, .layout-table .bullets li {
      font-size: 30pt; line-height: 1.18; margin: 0.04in 0;
    }
    li { color: #2A2118; }
    .media-col {
      display: flex;
      flex-direction: column;
      gap: 0.12in;
      justify-content: center;
      max-height: 100%;
    }
    .shot-frame {
      border: 2px solid #E8D8C4;
      border-radius: 10px;
      background: #fff;
      box-shadow: 0 6px 18px rgba(42, 33, 24, 0.12);
      overflow: hidden;
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    .browser-chrome {
      display: flex; align-items: center; gap: 6px;
      padding: 6px 10px; background: #F0EBE4; border-bottom: 1px solid #E8D8C4;
      font-size: 11pt; color: #6B5C4E;
    }
    .browser-chrome span {
      width: 9px; height: 9px; border-radius: 50%; background: #C4B5A5;
    }
    .browser-chrome small { margin-left: auto; font-size: 10pt; }
    .shot-frame img {
      width: 100%; height: auto; max-height: 5.6in; object-fit: contain; object-position: top;
      display: block;
    }
    .layout-split .shot-frame img { max-height: 2.12in; }
    .layout-split .media-col .shot-frame:only-child img { max-height: 4.82in; }
    .media-col { max-height: 100%; overflow: hidden; align-self: stretch; }
    .layout-table h1 { font-size: 38pt; line-height: 1.08; margin-bottom: 0.01in; }
    .layout-table .bullets li { font-size: 23pt; line-height: 1.14; margin: 0.015in 0; }
    .layout-table .slide-inner { padding-top: 0.3in; }
    .dep-cards {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.08in 0.12in;
      margin-top: 0.04in;
      flex: 1 1 auto;
    }
    .dep-card:nth-child(4) { grid-column: 1; }
    .dep-card:nth-child(5) { grid-column: 2; }
    .dep-card {
      border: 2px solid #E8D8C4;
      border-radius: 10px;
      padding: 0.07in 0.1in 0.08in;
      background: #fff;
      box-shadow: 0 2px 8px rgba(42, 33, 24, 0.06);
    }
    .dep-provider {
      font-family: "Mukta", sans-serif;
      font-size: 24pt;
      font-weight: 700;
      line-height: 1.12;
      color: #0D7C66;
      margin-bottom: 0.03in;
    }
    .dep-line {
      font-size: 22pt;
      line-height: 1.22;
      color: #2A2118;
      margin: 0.02in 0;
    }
    .dep-line span {
      font-weight: 700;
      color: #5C4A3A;
      margin-right: 0.06in;
    }
    .slide-footer {
      flex-shrink: 0;
      font-size: 14pt; color: #8A7968;
      padding-top: 0.08in;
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
    if (s.tableRows) {
      for (const row of s.tableRows) {
        n += row.replace(/\|/g, " ").split(/\s+/).filter(Boolean).length;
      }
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
      const ceiling = footer.getBoundingClientRect().top - 8;
      const stack = slide.querySelector("[data-content-stack]");
      if (stack) {
        const stackRect = stack.getBoundingClientRect();
        if (stack.scrollHeight > stack.clientHeight + 4) {
          out.push({ slide: n, type: "stack-scroll", scroll: stack.scrollHeight, client: stack.clientHeight });
        }
        stack.querySelectorAll("h1, .callout, li, .dep-card, .dep-provider, .dep-line").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.bottom > ceiling) {
            out.push({
              slide: n,
              type: el.tagName + (el.className ? `.${String(el.className).split(" ")[0]}` : ""),
              bottom: Math.round(r.bottom),
              ceiling: Math.round(ceiling),
            });
          }
        });
      }
    });
    return out;
  });
  return issues;
}

async function main() {
  const md = fs.readFileSync(MD, "utf8");
  const slides = parseSlides(md);
  if (slides.length !== SLIDE_COUNT) throw new Error(`Expected ${SLIDE_COUNT} slides, got ${slides.length}`);

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const hw = s.headline.split(/\s+/).length;
    if (hw > 18) throw new Error(`Slide ${i + 1}: headline too long (${hw} words)`);
    if (s.tableRows) {
      if (s.bullets.length < 1 || s.bullets.length > 2) {
        throw new Error(`Slide ${i + 1}: deps slide needs 1–2 bullets, got ${s.bullets.length}`);
      }
      continue;
    }
    const maxBullets = s.shot || s.shot2 ? 5 : 4;
    const minBullets = 2;
    if (s.bullets.length < minBullets || s.bullets.length > maxBullets) {
      throw new Error(`Slide ${i + 1}: need ${minBullets}–${maxBullets} bullets, got ${s.bullets.length}`);
    }
    const maxWords = s.shot ? 22 : 16;
    for (const b of s.bullets) {
      const w = b.split(/\s+/).filter(Boolean).length;
      if (w > maxWords) throw new Error(`Slide ${i + 1}: bullet too long (${w} words): ${b.slice(0, 60)}…`);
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

  const cols = 5;
  const rows = Math.ceil(slides.length / cols);
  const thumbW = Math.round(SLIDE_W / 5);
  const thumbH = Math.round(SLIDE_H / 5);
  const sheetW = cols * thumbW;
  const sheetH = rows * thumbH + 48;
  const sheetHtml = `<!DOCTYPE html><html><body style="margin:0;background:#222;">
  <div style="font:18px sans-serif;color:#fff;padding:10px 14px;">Sahara hackathon pitch · ${slides.length} slides @ ${DPI}dpi</div>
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
  const pdfBytes = fs.statSync(OUT).size;
  console.log("wrote", OUT);
  console.log("wrote", ART_PDF);
  console.log("wrote", ART_SHEET);
  console.log("slides:", slides.length, "deck_words:", words, "pdf_bytes:", pdfBytes);
  console.log("slide_png_100dpi:", SLIDE_DIR);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});