/**
 * Align locale packs with hi placeholder structure (fixes stray {sal} from LLM drafts).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LOCALES } from "../src/lib/content/locales";

const ROOT = join(process.cwd(), "content");
type Entry = { display: string; spoken: string };

function ph(s: string): string {
  return [...s.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join("|");
}

const hi = JSON.parse(readFileSync(join(ROOT, "hi", "prompts.json"), "utf8")) as Record<string, Entry>;

for (const locale of LOCALES) {
  if (locale === "hi") continue;
  const path = join(ROOT, locale, "prompts.json");
  const pack = JSON.parse(readFileSync(path, "utf8")) as Record<string, Entry>;
  const out: Record<string, Entry> = {};
  for (const id of Object.keys(hi)) {
    const base = hi[id];
    const cur = pack[id] ?? base;
    const useSpoken = ph(cur.spoken) === ph(base.spoken) ? cur.spoken : base.spoken;
    const useDisplay = ph(cur.display) === ph(base.display) ? cur.display : base.display;
    out[id] = { display: useDisplay, spoken: useSpoken };
  }
  writeFileSync(path, `${JSON.stringify(out, null, 2)}\n`);
}

console.log("Normalized locale packs to hi placeholder parity.");