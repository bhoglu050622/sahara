import { describe, expect, it } from "vitest";
import { getGeminiSafetyTimeoutMs, parseSaharaEnv, resetSaharaEnvCache } from "@/lib/env";

describe("parseSaharaEnv", () => {
  it("defaults to demo mode with an empty env", () => {
    resetSaharaEnvCache();
    const env = parseSaharaEnv({});
    expect(env.mode).toBe("demo");
  });

  it("parses live mode when SAHARA_MODE=live", () => {
    const env = parseSaharaEnv({ SAHARA_MODE: "live" });
    expect(env.mode).toBe("live");
  });

  it("treats unknown SAHARA_MODE values as demo", () => {
    const env = parseSaharaEnv({ SAHARA_MODE: "staging" });
    expect(env.mode).toBe("demo");
  });
});

describe("getGeminiSafetyTimeoutMs", () => {
  it("defaults to 2500 and clamps 500–6000", () => {
    expect(getGeminiSafetyTimeoutMs({})).toBe(2500);
    expect(getGeminiSafetyTimeoutMs({ GEMINI_SAFETY_TIMEOUT_MS: "100" })).toBe(500);
    expect(getGeminiSafetyTimeoutMs({ GEMINI_SAFETY_TIMEOUT_MS: "99999" })).toBe(6000);
    expect(getGeminiSafetyTimeoutMs({ GEMINI_SAFETY_TIMEOUT_MS: "3200" })).toBe(3200);
  });
});