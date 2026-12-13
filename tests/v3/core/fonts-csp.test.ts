import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const PUBLIC = path.join(process.cwd(), "public");

function htmlFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) htmlFiles(full, out);
    else if (ent.name.endsWith(".html")) out.push(full);
  }
  return out;
}

describe("self-hosted fonts", () => {
  it("has no fonts.googleapis.com in public html", () => {
    const bad: string[] = [];
    for (const file of htmlFiles(PUBLIC)) {
      const text = fs.readFileSync(file, "utf8");
      if (/fonts\.googleapis\.com/i.test(text)) bad.push(path.relative(PUBLIC, file));
    }
    expect(bad).toEqual([]);
  });
});