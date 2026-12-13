import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildEvalDisplayRows,
  formatEvalGeneratedAtIst,
  localeSampleSize,
  type SafetyEvalReport,
} from "@/lib/safety-eval-report";

describe("/safety eval table data", () => {
  const report = JSON.parse(
    readFileSync(join(process.cwd(), "public/safety-eval.json"), "utf8"),
  ) as SafetyEvalReport;

  it("matches public/safety-eval.json set size and per-locale N/recall/false-stop", () => {
    const rows = buildEvalDisplayRows(report);
    expect(rows.length).toBe(report.locales.length);

    for (const display of rows) {
      const source = report.locales.find((l) => l.locale === display.locale);
      expect(source, display.locale).toBeDefined();
      expect(display.n).toBe(localeSampleSize(source!));
      expect(display.recallLabel).toBe(`${(source!.recall * 100).toFixed(1)}%`);
      expect(display.falseStopLabel).toBe(`${(source!.falseStopRate * 100).toFixed(1)}%`);
      expect(display.lastRunIst).toBe(formatEvalGeneratedAtIst(report.generatedAt));
    }
  });

  it("wires eval rows to data-testid attributes on the page component", () => {
    const pageSource = readFileSync(join(process.cwd(), "src/components/pages/safety/safety-evidence.tsx"), "utf8");
    expect(pageSource).toContain("data-testid={`safety-eval-row-${row.locale}`}");
    expect(pageSource).toContain('data-testid="safety-eval-set-size"');
    expect(pageSource).toContain("data-n={row.n}");
    expect(pageSource).toContain("data-recall={row.recallLabel}");
  });
});