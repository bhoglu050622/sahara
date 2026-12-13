import { describe, expect, it } from "vitest";
import { moodFrom } from "@/v3/domain/flow";
import { moodFromUtterance, wordsPerSec } from "../src/mood-metrics";

describe("mood metrics (gateway)", () => {
  it("matches domain moodFrom for utterance heuristics", () => {
    const wps = wordsPerSec("namaste kaise hain aap", 2000);
    const gw = moodFromUtterance("namaste kaise hain aap", { wordsPerSec: wps, rmsDb: -22 });
    const domain = moodFrom({ wordsPerSec: wps, rmsDb: -22 });
    expect(gw).toEqual(domain);
  });
});