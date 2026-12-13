import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const LEDGER_PATH = join(process.cwd(), "docs/claim-ledger.md");

const EVIDENCE_PATH = /`((?:src|tests|public|docs|scripts|content|services)\/[^`\s(]+)`/g;

describe("claim ledger", () => {
  it("exists and every cited repo path is present", () => {
    expect(existsSync(LEDGER_PATH)).toBe(true);
    const text = readFileSync(LEDGER_PATH, "utf8");
    const paths = new Set<string>();
    for (const match of text.matchAll(EVIDENCE_PATH)) {
      paths.add(match[1]);
    }
    expect(paths.size).toBeGreaterThan(5);
    const missing: string[] = [];
    for (const rel of paths) {
      // docs/plan/ is the private build plan: gitignored on purpose, so a fresh clone (Docker build) won't have it.
      if (rel.startsWith("docs/plan/")) continue;
      const abs = join(process.cwd(), rel);
      if (!existsSync(abs)) missing.push(rel);
    }
    expect(missing, `missing evidence paths: ${missing.join(", ")}`).toEqual([]);
  });

  it("points at the published eval artifact", () => {
    const text = readFileSync(LEDGER_PATH, "utf8");
    expect(text).toContain("public/safety-eval.json");
    expect(text).toContain("src/app/safety/page.tsx");
  });
});