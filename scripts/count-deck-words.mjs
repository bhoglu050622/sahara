import fs from "node:fs";
const md = fs.readFileSync("docs/pitch-deck.md", "utf8");
const bodies = md.split(/^# Slide \d+ —/m).slice(1);
let total = 0;
bodies.forEach((b, i) => {
  const w = b.replace(/[#*|`\-|]/g, " ").split(/\s+/).filter(Boolean).length;
  total += w;
  console.log(`slide ${i + 1}: ${w}`);
});
console.log("slides", bodies.length, "total", total);