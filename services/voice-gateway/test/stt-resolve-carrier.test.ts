import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveSttAdapter } from "../src/stt/resolve";

describe("resolveSttAdapter (carrier script gate)", () => {
  beforeEach(() => {
    vi.stubEnv("SARVAM_API_KEY", "test-sarvam-key");
    delete process.env.AZURE_SPEECH_KEY;
  });

  it("uses Sarvam when no persona script is passed (Vobiz phone path)", () => {
    const stt = resolveSttAdapter({ locale: "hi" });
    expect(stt.constructor.name).toBe("SarvamStt");
  });

  it("uses StubStt when a script is provided (fake / sim)", () => {
    const stt = resolveSttAdapter({
      locale: "hi",
      script: [{ atMs: 0, final: "haan" }],
    });
    expect(stt.constructor.name).toBe("StubStt");
  });
});