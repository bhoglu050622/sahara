import { describe, expect, it, vi } from "vitest";

vi.mock("@/v4/runtime/providers", () => ({ getProviderConfig: vi.fn(async () => null), reserveSpend: vi.fn(async () => true) }));

import {
  allowDelivery,
  composeFamilyMessage,
  deliverFamilyUpdate,
  familySendDecision,
  templateAlert,
  templateSummary,
  type LiveSessionReport,
} from "@/v4/live/summary";

const base: LiveSessionReport = {
  sessionId: "s1",
  kind: "summary",
  lang: "hi",
  transcript: [
    { who: "papa", text: "haan ji, main taiyaar hoon" },
    { who: "sahara", text: "Shabaash Papa ji, dheere se haath upar." },
  ],
  reps: 7,
  target: 8,
  pains: [{ level: "thoda", where: "knee" }],
  stops: 1,
  minutes: 11,
};

describe("family summary templates", () => {
  it("Hindi/Hinglish summary has the real numbers and the not-a-doctor footer", () => {
    const t = templateSummary(base);
    expect(t).toContain("7/8");
    expect(t).toContain("thoda pain (knee)");
    expect(t).toContain("11 min");
    expect(t).toContain("doctor nahi");
  });
  it("English summary when Papa ji spoke English", () => {
    expect(templateSummary({ ...base, lang: "en-IN" })).toMatch(/finished his Sahara session/);
  });
  it("Stop 9 and bahut alerts are explicit and deterministic", () => {
    const stop = templateAlert({ ...base, kind: "alert", alertReason: "stop9", at: "2026-12-13T01:48:00Z" });
    expect(stop).toContain("pressed STOP (9)");
    expect(stop).toContain("07:18");
    expect(stop).toContain("112");
    const pain = templateAlert({ ...base, kind: "alert", alertReason: "pain_bahut", pains: [{ level: "bahut", where: "shoulder" }] });
    expect(pain).toContain("bahut dard");
    expect(pain).toContain("shoulder");
  });
});

describe("composeFamilyMessage", () => {
  it("uses Gemini Flash-Lite with the real transcript", async () => {
    const fetchImpl = vi.fn(async (_u: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.contents[0].parts[0].text).toContain("main taiyaar hoon");
      expect(body.contents[0].parts[0].text).toContain("7/8");
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Rohit, Papa ji ne aaj 7 arm raises kiye." }] } }] }), { status: 200 });
    });
    const r = await composeFamilyMessage(base, { apiKey: "k", fetch: fetchImpl as unknown as typeof fetch });
    expect(r.source).toBe("gemini");
    expect(r.text).toContain("Rohit, Papa ji");
  });
  it("falls back to the template on error/timeout or no key", async () => {
    const bad = (async () => new Response("x", { status: 500 })) as unknown as typeof fetch;
    expect((await composeFamilyMessage(base, { apiKey: "k", fetch: bad })).source).toBe("template");
    expect((await composeFamilyMessage(base, { apiKey: null })).source).toBe("template");
  });
  it("alerts never wait on a model", async () => {
    const fetchImpl = vi.fn();
    const r = await composeFamilyMessage({ ...base, kind: "alert", alertReason: "stop9" }, { apiKey: "k", fetch: fetchImpl as never });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(r.source).toBe("template");
  });
});

describe("send guards — zero live sends unless explicitly enabled", () => {
  const allowed = (p: string) => p === "+919876543210";
  it("dry-runs by default", () => {
    expect(familySendDecision({ SAHARA_MODE: "live" }, allowed, "+919876543210")).toMatchObject({ send: false, reason: "dry_run" });
  });
  it("needs live mode, a recipient and the allow-list", () => {
    expect(familySendDecision({ SAHARA_FAMILY_WHATSAPP: "live" }, allowed, "+919876543210").reason).toBe("not_live_mode");
    expect(familySendDecision({ SAHARA_FAMILY_WHATSAPP: "live", SAHARA_MODE: "live" }, allowed, undefined).reason).toBe("no_recipient");
    expect(familySendDecision({ SAHARA_FAMILY_WHATSAPP: "live", SAHARA_MODE: "live", SAHARA_FAMILY_WHATSAPP_TO: "+919999999999" }, allowed).reason).toBe("not_allowlisted");
    expect(familySendDecision({ SAHARA_FAMILY_WHATSAPP: "live", SAHARA_MODE: "live" }, allowed, "+919876543210")).toMatchObject({ send: true, to: "+919876543210" });
  });
  it("deliverFamilyUpdate does not call the sender on a dry run", async () => {
    const send = vi.fn();
    const r = await deliverFamilyUpdate({ ...base, kind: "alert", alertReason: "stop9" }, { decide: () => ({ send: false, reason: "dry_run" }), send });
    expect(send).not.toHaveBeenCalled();
    expect(r).toMatchObject({ sent: false, reason: "dry_run" });
    expect(r.text).toContain("STOP");
  });
  it("sends through the injected Twilio sender only when the decision allows", async () => {
    const send = vi.fn(async () => ({ ok: true, providerMessageId: "SM1", request: { url: "", form: {} } }));
    const r = await deliverFamilyUpdate({ ...base, kind: "alert", alertReason: "pain_bahut" }, { decide: () => ({ send: true, reason: "live", to: "+919876543210" }), send });
    expect(send).toHaveBeenCalledOnce();
    expect(r).toMatchObject({ sent: true, providerMessageId: "SM1" });
  });
  it("dedupes: one summary per session, one alert per minute", () => {
    expect(allowDelivery({ sessionId: "d1", kind: "summary" })).toBe(true);
    expect(allowDelivery({ sessionId: "d1", kind: "summary" })).toBe(false);
    expect(allowDelivery({ sessionId: "d1", kind: "alert" }, 1_000)).toBe(true);
    expect(allowDelivery({ sessionId: "d1", kind: "alert" }, 30_000)).toBe(false);
    expect(allowDelivery({ sessionId: "d1", kind: "alert" }, 62_000)).toBe(true);
  });
});

describe("family summary across languages", async () => {
  const { languagesUsed } = await import("@/v4/live/summary");
  const mixed: LiveSessionReport = {
    ...base,
    transcript: [
      { who: "papa", text: "हाँ जी, मैं तैयार हूँ" },
      { who: "sahara", text: "शाबाश पापा जी" },
      { who: "papa", text: "ஆமாம், நான் தயார்" },
      { who: "papa", text: "ok" },
    ],
  };
  it("lists every language Papa ji used, in order", () => {
    expect(languagesUsed(mixed)).toEqual(["hi-IN", "ta-IN"]);
    expect(languagesUsed({ ...base, languages: ["od-IN"], transcript: [] })).toEqual(["od-IN"]);
    expect(languagesUsed({ ...base, transcript: [] })).toEqual(["hi-IN"]);
  });
  it("template mentions the languages in Hinglish or English for Rohit", () => {
    expect(templateSummary(mixed)).toContain("Papa ji ne Hindi aur Tamil mein baat ki.");
    expect(templateSummary({ ...mixed, lang: "en-IN" })).toContain("He spoke in Hindi and Tamil.");
    expect(templateSummary(base)).not.toContain("mein baat ki");
  });
  it("Gemini prompt carries the languages used", async () => {
    const fetchImpl = vi.fn(async (_u: unknown, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body)).contents[0].parts[0].text).toContain("Languages Papa ji used (in order): Hindi, Tamil.");
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Rohit, Papa ji ne Hindi aur Tamil mein baat ki." }] } }] }), { status: 200 });
    });
    const r = await composeFamilyMessage(mixed, { apiKey: "k", fetch: fetchImpl as unknown as typeof fetch });
    expect(r.source).toBe("gemini");
  });
});
