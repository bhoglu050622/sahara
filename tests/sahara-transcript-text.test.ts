import { describe, expect, it } from "vitest";
import { saharaTranscriptText } from "@/lib/voice/sahara-transcript-text";

describe("saharaTranscriptText", () => {
  it("uses Devanagari on hi", () => {
    expect(saharaTranscriptText("hi", "Namaste", "नमस्ते")).toBe("नमस्ते");
  });
  it("uses Latin on hi-Latn", () => {
    expect(saharaTranscriptText("hi-Latn", "Namaste ji", "नमस्ते")).toBe("Namaste ji");
  });
  it("uses Gurmukhi on pa when alt is set", () => {
    expect(saharaTranscriptText("pa", "Sat sri akaal", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ")).toBe("ਸਤ ਸ੍ਰੀ ਅਕਾਲ");
  });
});