import { describe, expect, it } from "vitest";
import { pickFemaleVoice } from "@/lib/client/voice";

const v = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;

describe("pickFemaleVoice", () => {
  it("prefers a natural female Hindi voice and skips male ones", () => {
    const voices = [v("Rishi", "hi-IN"), v("Microsoft Hemant - Hindi (India)", "hi-IN"), v("Lekha", "hi-IN"), v("Google हिन्दी", "hi-IN")];
    expect(pickFemaleVoice(voices, "hi")?.name).toBe("Google हिन्दी");
    expect(pickFemaleVoice([v("Rishi", "hi-IN"), v("Lekha", "hi-IN")], "hi")?.name).toBe("Lekha");
    expect(pickFemaleVoice([v("Microsoft Swara Online (Natural) - Hindi (India)", "hi-IN"), v("Google हिन्दी", "hi-IN")], "hi")?.name).toMatch(/Swara/);
  });
  it("never returns a known male voice", () => {
    expect(pickFemaleVoice([v("Rishi", "en-IN"), v("Microsoft Prabhat - English (India)", "en-IN")], "en")).toBeNull();
    expect(pickFemaleVoice([v("Microsoft Madhur Online (Natural)", "hi-IN")], "hi")).toBeNull();
  });
  it("falls back through Indian English to UK female and Samantha", () => {
    expect(pickFemaleVoice([v("Daniel", "en-GB"), v("Veena", "en-IN"), v("Samantha", "en-US")], "en")?.name).toBe("Veena");
    expect(pickFemaleVoice([v("Google UK English Male", "en-GB"), v("Google UK English Female", "en-GB")], "en")?.name).toBe("Google UK English Female");
    expect(pickFemaleVoice([v("Alex", "en-US"), v("Samantha", "en-US")], "en")?.name).toBe("Samantha");
  });
});
