import { describe, expect, it } from "vitest";
import { DEMO_ELDER_PHONE, DEMO_IDS, LEGACY_DEMO_ELDER_PHONE } from "@/lib/auth/constants";
import { buildSeedData } from "@/lib/server/seed";
import { migrateLegacyDemoPhone } from "@/lib/server/store";

describe("seeded Papa ji number", () => {
  it("seeds +917892578216 and never the legacy number", () => {
    expect(DEMO_ELDER_PHONE).toBe("+917892578216");
    const d = buildSeedData();
    expect(d.elders.find((e) => e.id === DEMO_IDS.elder)?.phone).toBe("+917892578216");
    expect(d.users.find((u) => u.id === DEMO_IDS.elderUser)?.phone).toBe("+917892578216");
    expect(JSON.stringify(d)).not.toContain(LEGACY_DEMO_ELDER_PHONE);
  });

  it("rewrites a legacy demo row in an old store, and only the demo rows", () => {
    const d = buildSeedData();
    const elder = d.elders.find((e) => e.id === DEMO_IDS.elder)!;
    const user = d.users.find((u) => u.id === DEMO_IDS.elderUser)!;
    elder.phone = LEGACY_DEMO_ELDER_PHONE;
    user.phone = LEGACY_DEMO_ELDER_PHONE;
    d.users.push({ id: "real-user", name: "Someone", phone: LEGACY_DEMO_ELDER_PHONE, role: "family", onboardingComplete: true, createdAt: new Date().toISOString() });
    expect(migrateLegacyDemoPhone(d)).toBe(true);
    expect(elder.phone).toBe(DEMO_ELDER_PHONE);
    expect(user.phone).toBe(DEMO_ELDER_PHONE);
    expect(d.users.find((u) => u.id === "real-user")?.phone).toBe(LEGACY_DEMO_ELDER_PHONE);
    expect(migrateLegacyDemoPhone(d)).toBe(false);
  });

  it("does not create a duplicate login when another account already owns the new number", () => {
    const d = buildSeedData();
    const user = d.users.find((u) => u.id === DEMO_IDS.elderUser)!;
    user.phone = LEGACY_DEMO_ELDER_PHONE;
    d.users.push({ id: "aman-family", name: "Aman", phone: DEMO_ELDER_PHONE, role: "family", onboardingComplete: true, createdAt: new Date().toISOString() });
    migrateLegacyDemoPhone(d);
    expect(d.users.filter((u) => u.phone === DEMO_ELDER_PHONE)).toHaveLength(1);
  });
});
