import { describe, expect, it } from "vitest";
import { loadLocaleStatus, loadPromptPack, type Locale } from "@/lib/content";
import { activeConsent, canPlaceScheduledCall, recordConsentGrant, recordConsentRevoked } from "@/lib/server/consent";
import { schedulerTick } from "@/lib/server/call-scheduler";
import { buildSeedData } from "@/lib/server/seed";
import { consentChipText } from "@/lib/consent-display";
import { createEngine, runScript, step } from "@/lib/conversation/engine";
import type { StoreData } from "@/lib/types";

const HERO_REVIEWED: Locale[] = ["hi", "hi-Latn", "en-IN"];

describe("consent ledger (WP-07)", () => {
  it("refuses scheduled calls when there is no active consent", async () => {
    const store = buildSeedData();
    store.consents = [];
    const elder = store.elders[0]!;
    const tick = await schedulerTick(store, {
      dueOnly: () => true,
      placeCall: async () => ({ placed: true }),
    });
    expect(tick.placed).toHaveLength(0);
    expect(tick.skipped).toContainEqual({ elderId: elder.id, reason: "no_active_consent" });
    expect(canPlaceScheduledCall(elder.id, store.consents)).toBe(false);
  });

  it("places no call on the next tick after revoke", async () => {
    const store = buildSeedData();
    const elder = store.elders[0]!;
    recordConsentRevoked(store, {
      elderId: elder.id,
      locale: "hi",
      method: "keypad",
      evidence: ["keypad:0"],
    });
    const tick = await schedulerTick(store, {
      dueOnly: () => true,
      placeCall: async () => ({ placed: true }),
    });
    expect(tick.placed).toHaveLength(0);
    expect(canPlaceScheduledCall(elder.id, store.consents ?? [])).toBe(false);
  });

  it("formats the family consent chip with date and method", () => {
    const store = buildSeedData();
    const consent = activeConsent(store.elders[0]!.id, store.consents ?? []);
    expect(consent).toBeTruthy();
    const en = consentChipText(consent, "en-IN");
    const hi = consentChipText(consent, "hi");
    expect(en).toMatch(/Consent: agreed/);
    expect(en).toMatch(/voice|keypad/);
    expect(hi).toMatch(/सहमति:/);
    const latn = consentChipText(consent, "hi-Latn");
    expect(latn).toMatch(/^Sahmati:/);
    expect(latn).not.toMatch(/[\u0900-\u097F]/);
    expect(en).not.toContain("v1");
    expect(hi).not.toContain("v1");
  });

  it("includes reviewed consent script keys for hero locales", () => {
    for (const locale of HERO_REVIEWED) {
      const pack = loadPromptPack(locale);
      expect(pack["consent.ledger.intro"]).toBeDefined();
      expect(pack["disclosure.short"]).toBeDefined();
      expect(pack["question.consent.ledger"]).toBeDefined();
      expect(loadLocaleStatus(locale).status).toBe("reviewed");
    }
    const pa = loadPromptPack("pa");
    expect(pa["consent.ledger.intro"]).toBeDefined();
    expect(loadLocaleStatus("pa").status).toBe("draft");
  });

  it("runs the first-call ledger before exercise consent", () => {
    const res = step(
      createEngine({
        salutation: "Papa ji",
        condition: "knee_pain",
        language: "hindi",
        callTime: "07:30",
        familyName: "Rohit",
        ledgerConsentGranted: false,
        quick: true,
        sessionDate: "2026-12-11",
      }),
      { type: "start" },
    );
    expect(res.state.awaiting).toBe("consent_ledger");
    const granted = runScript(
      {
        salutation: "Papa ji",
        condition: "knee_pain",
        language: "hindi",
        callTime: "07:30",
        familyName: "Rohit",
        ledgerConsentGranted: false,
        quick: true,
        sessionDate: "2026-12-11",
      },
      ["haan ji"],
    );
    expect(granted.state.ledgerOutcome).toBe("granted");
    expect(granted.state.awaiting).toBe("consent");
  });

  it("records a grant that satisfies the scheduler", () => {
    const store: StoreData = { ...buildSeedData(), consents: [] };
    const elderId = store.elders[0]!.id;
    recordConsentGrant(store, {
      elderId,
      locale: "hi",
      method: "voice",
      evidence: ["test:yes"],
    });
    expect(canPlaceScheduledCall(elderId, store.consents)).toBe(true);
  });
});