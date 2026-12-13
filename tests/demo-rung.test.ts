import { afterEach, describe, expect, it } from "vitest";
import { prototypeChipFromRung, getDemoRungSnapshot } from "@/lib/demo-rung";
import { resetSaharaEnvCache } from "@/lib/env";

describe("demo rung", () => {
  afterEach(() => {
    delete process.env.SAHARA_DEMO_RUNG;
    delete process.env.SAHARA_MODE;
    delete process.env.SAHARA_VOBIZ_FINALE_GO;
    resetSaharaEnvCache();
  });

  it("maps ladder rungs to prototype chips", () => {
    expect(prototypeChipFromRung(0)).toBe("keypad");
    process.env.SAHARA_VOBIZ_FINALE_GO = "go";
    expect(prototypeChipFromRung(0)).toBe("live");
    expect(prototypeChipFromRung(1)).toBe("browser");
    expect(prototypeChipFromRung(2)).toBe("browser");
    expect(prototypeChipFromRung(3)).toBe("replay");
  });

  it("defaults to browser rung in demo mode", () => {
    process.env.SAHARA_MODE = "demo";
    resetSaharaEnvCache();
    expect(getDemoRungSnapshot().chip).toBe("browser");
  });
});