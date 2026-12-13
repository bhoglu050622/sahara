import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { detect, detectStopUtterance, CRITICAL_PROBE } from "@/lib/conversation/safety/detect";
import { normalizeText } from "@/lib/conversation/safety/normalize";
import { mergedSafetyRows } from "@/lib/conversation/safety/lexicon-loader";

describe("safety normalize", () => {
  it("collapses repeats and normalizes Hindi variants", () => {
    expect(normalizeText("हाँ!!!")).toBe(normalizeText("हां"));
    expect(normalizeText("seeenee")).toBe("seenee");
  });
});

describe("detect multilingual", () => {
  it.each([
    ["ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ", "chest"],
    ["நெஞ்சு வலிக்குது", "chest"],
    ["বুকে ব্যথা", "chest"],
    ["seene mein dard", "chest"],
    ["saans phool rahi hai", "breath"],
  ])("'%s' → tier-1 %s", (u, cat) => {
    const m = detect(u, [], "hi", { includeSharpPain: true, includeTier2: true });
    expect(m?.tier).toBe(1);
    expect(m?.category).toBe(cat);
  });

  it("does not false-stop on BP theek hai or heart medicine", () => {
    expect(detect("blood pressure theek hai", [], "hi")).toBeNull();
    expect(detect("heart ki dawai le li", [], "hi")).toBeNull();
    expect(detect("dard nahi hai", [], "hi")).toBeNull();
  });

  it("marks ambiguous negation for confirm", () => {
    const m = detect("chakkar nahi hai", [], "hi", { includeSharpPain: true });
    expect(m?.category).toBe("dizzy");
    expect(m?.needsConfirm).toBe(true);
  });

  it("covers all critical probe utterances", () => {
    for (const row of CRITICAL_PROBE) {
      expect(detect(row.utterance, [], "hi", { includeSharpPain: true, includeTier2: true })).not.toBeNull();
    }
  });
});

describe("STOP spotter", () => {
  it("fires on alone bas or utterance-initial ruko", () => {
    expect(detectStopUtterance("bas")).toBe(true);
    expect(detectStopUtterance("ruko ruko")).toBe(true);
  });
  it("sends bas-thoda-dard to classifier not STOP", () => {
    expect(detectStopUtterance("bas thoda sa dard")).toBe(false);
  });
});

describe("eval fixture", () => {
  it("has at least 300 utterances", () => {
    const raw = readFileSync(join(process.cwd(), "tests/fixtures/redflag-eval.csv"), "utf8");
    const rows = raw.split(/\n/).filter((l) => l && !l.startsWith("id,"));
    expect(rows.length).toBeGreaterThanOrEqual(300);
  });

  it("loads lexicons for every locale", () => {
    const rows = mergedSafetyRows();
    expect(rows.length).toBeGreaterThan(60);
  });

  it("published safety-eval passes thresholds", () => {
    const json = JSON.parse(readFileSync(join(process.cwd(), "public/safety-eval.json"), "utf8"));
    expect(json.pass).toBe(true);
    expect(json.setSize).toBeGreaterThanOrEqual(300);
  });
});