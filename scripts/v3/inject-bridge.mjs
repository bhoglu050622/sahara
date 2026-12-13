#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const PUBLIC = path.join(ROOT, "public");
const BRIDGE = '<script src="/shared/sahara-api.js" defer></script>';
const FONT_LINK = '<link rel="stylesheet" href="/fonts/fonts.css">';

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.name.endsWith(".html")) out.push(full);
  }
  return out;
}

for (const file of walk(PUBLIC)) {
  let html = fs.readFileSync(file, "utf8");
  let changed = false;
  if (!html.includes(BRIDGE)) {
    html = html.replace(/<\/body>/i, `${BRIDGE}\n</body>`);
    changed = true;
  }
  const googleFonts = /<link[^>]+fonts\.googleapis\.com[^>]*>/gi;
  if (googleFonts.test(html)) {
    html = html.replace(googleFonts, FONT_LINK);
    changed = true;
  }
  if (changed) fs.writeFileSync(file, html);
}

console.log("inject-bridge: done");