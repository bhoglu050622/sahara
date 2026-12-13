import { describe, expect, it } from "vitest";
import { DEFAULT_SESSION_SECRET, assertSaharaBootEnv } from "@/lib/env";

const goodSecret = "x".repeat(32);

describe("live mode session secret boot guard", () => {
  it("allows demo mode with the default secret", () => {
    expect(() =>
      assertSaharaBootEnv({ SAHARA_MODE: "demo", SAHARA_SESSION_SECRET: DEFAULT_SESSION_SECRET }),
    ).not.toThrow();
  });

  it("refuses live mode without a secret", () => {
    expect(() => assertSaharaBootEnv({ SAHARA_MODE: "live" })).toThrow(/requires SAHARA_SESSION_SECRET/i);
  });

  it("refuses live mode when the secret is shorter than 32 characters", () => {
    expect(() => assertSaharaBootEnv({ SAHARA_MODE: "live", SAHARA_SESSION_SECRET: "short" })).toThrow(/32 characters/i);
  });

  it("refuses live mode with the repository default secret", () => {
    expect(() =>
      assertSaharaBootEnv({ SAHARA_MODE: "live", SAHARA_SESSION_SECRET: DEFAULT_SESSION_SECRET }),
    ).toThrow(/repository default/i);
  });

  it("accepts live mode with a long custom secret", () => {
    expect(() => assertSaharaBootEnv({ SAHARA_MODE: "live", SAHARA_SESSION_SECRET: goodSecret })).not.toThrow();
  });
});