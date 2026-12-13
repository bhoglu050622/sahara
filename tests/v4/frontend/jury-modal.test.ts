import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  JURY_PILLARS,
  UNIT_ECONOMICS,
  allJuryText,
  pillarCount,
} from "../../../public/shared/v4-jury-content.mjs";

const root = join(process.cwd());

describe("Round 2 jury content", () => {
  it("defines four weighted pillars", () => {
    expect(pillarCount()).toBe(4);
    expect(JURY_PILLARS).toHaveLength(4);
    for (const p of JURY_PILLARS) {
      expect(p.weight).toBe("25%");
      expect(p.bullets.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("labels unit economics as an estimate", () => {
    expect(UNIT_ECONOMICS.caption).toMatch(/estimate/i);
    expect(UNIT_ECONOMICS.caption).toMatch(/not measured/i);
    expect(UNIT_ECONOMICS.totalLabel).toMatch(/estimate/i);
  });

  it("avoids Taya in jury copy", () => {
    expect(allJuryText()).not.toMatch(/Taya\s*ji/i);
    expect(allJuryText()).toContain("Papa ji");
    expect(allJuryText()).toContain("Rohit");
  });
});

describe("honest AI badges on home", () => {
  it("shows live stack badges and no Wispr Flow product badge", () => {
    const html = readFileSync(join(root, "public/index.html"), "utf8");
    expect(html).not.toMatch(/AI · Wispr Flow/);
    expect(html).not.toMatch(/data-ai="wispr"/);
    expect(html).toMatch(/AI · Sarvam (Voice|STT\/TTS)/);
    expect(html).toContain("AI · Gemini");
    expect(html).toContain("AI · Muse.ai Video");
    expect(html).toContain("On-Device MediaPipe");
    expect(html).toContain('data-testid="judge-sandbox-link"');
    expect(html).toContain("/app#judge-sandbox");
    expect(html).toContain("v4-jury-modal.js");
  });
});

describe("browser voice feature registry", () => {
  it("does not claim a live Wispr API in p3-features", async () => {
    const { buildP3Features } = await import("@/v3/core/p3-features");
    const row = buildP3Features().features.find((x) => x.id === "wispr-dictation");
    expect(row?.honestNote).toMatch(/Browser (voice|Web Speech)/i);
    expect(row?.honestNote).not.toMatch(/sent to Wispr/i);
    expect(row?.label).not.toMatch(/Wispr Flow dictation/);
  });
});