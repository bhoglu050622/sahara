import { describe, expect, it } from "vitest";
import { moodFrom } from "@/v3/domain/flow";

describe("moodFrom", () => {
  it("uses feel digit on keypad calls", () => {
    const m = moodFrom({ feelDigit: 1 });
    expect(m.mood).toBe("bright");
    expect(m.basis).toContain("keypad");
  });

  it("low energy when tired digit", () => {
    const m = moodFrom({ feelDigit: 2 });
    expect(m.energy).toBe("low");
  });

  it("voice rate can lower energy", () => {
    const m = moodFrom({ wordsPerSec: 0.8 });
    expect(m.basis).toContain("voice_rate");
    expect(m.energy).toBe("low");
  });

  it("combines keypad and voice signals", () => {
    const m = moodFrom({ feelDigit: 3, rmsDb: -40, pauseRatio: 0.5 });
    expect(m.mood).toBe("low");
    expect(m.basis.length).toBeGreaterThan(1);
  });
});