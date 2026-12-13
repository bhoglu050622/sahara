import { describe, expect, it } from "vitest";
import { mapSetupToElder, normalizePhone10, parseSetupTime12h } from "@/v3/core/setup-map";

const base = {
  yname: "Rohit",
  ywa: "9800011002",
  callname: "Papa ji",
  city: "Bengaluru",
  pphone: "9800011001",
  ptype: "keypad" as const,
  lang: "hi" as const,
  time: "7:30 AM",
  days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const,
  q_heart: "no" as const,
  q_fall: "no" as const,
  q_joint: "yes" as const,
  rel: "nephew",
};

describe("setup localStorage mapping", () => {
  it("maps every setup key field", () => {
    const { elder, ext } = mapSetupToElder(
      {
        ...base,
        days: [...base.days],
        q_avoid: "no jumping",
        program: "physio",
        clinicianCode: "NEHA",
      },
      "elder-1",
    );
    expect(parseSetupTime12h(base.time)).toBe("07:30");
    expect(normalizePhone10(base.pphone)).toBe("+919800011001");
    expect(elder.name).toBe("Papa ji");
    expect(elder.familyName).toBe("Rohit");
    expect(elder.familyWhatsapp).toBe("+919800011002");
    expect(elder.callTime).toBe("07:30");
    expect(ext.phoneType).toBe("keypad");
    expect(ext.callLang).toBe("hi");
    expect(ext.callDays).toHaveLength(7);
    expect(ext.screening.joint).toBe(true);
    expect(ext.screening.avoid).toBe("no jumping");
    expect(elder.limits?.noOverhead).toBe(true);
  });
});