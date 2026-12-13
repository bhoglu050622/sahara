import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readStore, updateStore } from "@/lib/server/store";
import { generateWeeklySummary, getLatestWeeklySummary } from "@/v3/insights/weekly";
import { buildElderFacts } from "@/v3/insights/facts";

describe("weekly summary", () => {
  beforeEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.SARVAM_API_KEY;
    delete process.env.SAHARA_ALLOW_TTS_SPEND;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.SARVAM_API_KEY;
    delete process.env.SAHARA_ALLOW_TTS_SPEND;
  });

  it("template mode without TTS keys leaves no audioPath", async () => {
    const elderId = readStore().elders[0]?.id;
    expect(elderId).toBeTruthy();
    const summary = await generateWeeklySummary(elderId!);
    expect(summary.mode).toBe("template");
    expect(summary.text.en).toMatch(/exercise coach/i);
    expect(summary.text.hi).toMatch(/व्यायाम कोच/);
    expect(summary.audioPath).toBeUndefined();
  });

  it("stats match elder facts for the last 7 days", async () => {
    const elderId = readStore().elders[0]?.id;
    expect(elderId).toBeTruthy();
    const facts = buildElderFacts(elderId!, 7);
    updateStore((data) => {
      data.weeklySummaries = [];
    });
    await generateWeeklySummary(elderId!);
    const latest = getLatestWeeklySummary(elderId!);
    expect(latest?.text.en).toContain(String(facts.sessionsDone));
    expect(latest?.text.en).toContain(String(facts.minutesTotal));
  });
});