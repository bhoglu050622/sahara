import { describe, expect, it, vi } from "vitest";
import { runScript, step, type EngineConfig } from "@/lib/conversation/engine";
import { shouldOpenSafetyOverlay } from "@/components/call/call-safety-ui";
import { LocalCallTransport } from "@/lib/client/gateway-client";

const hiHero: EngineConfig = {
  salutation: "Papa ji",
  condition: "knee_pain",
  language: "hindi",
  locale: "hi",
  callTime: "07:30",
  quick: true,
  sessionDate: "2026-12-11",
  ledgerConsentGranted: true,
  familyName: "Rohit",
};

const gateOk = ["nahi", "nahi"] as const;

describe("call screen (local mode)", () => {
  it("golden call completes in Hindi via scripted utterances (L2 engine)", () => {
    const script = ["haan ji", ...gateOk, "thoda", "theek hai", "haan", "theek", "koi dard nahi", "kam", "haan"];
    const r = runScript(hiHero, [...script]);
    expect(r.state.status).toBe("completed");
    expect(r.state.exercisesDone).toBe(4);
    expect(r.state.ended).toBe(true);
  });

  it("opens STOP overlay flag on keypad 9 in under 16 ms (pure check)", () => {
    const warm = runScript(hiHero, ["haan ji", ...gateOk]);
    const before = warm.state;
    const t0 = performance.now();
    const after = step(before, { type: "keypad", key: "9" }).state;
    const open = shouldOpenSafetyOverlay(before, after, { type: "keypad", key: "9" });
    expect(performance.now() - t0).toBeLessThan(16);
    expect(open).toBe(true);
    expect(after.ended).toBe(true);
  });

  it("flags red-flag overlay synchronously on chest pain", () => {
    const warm = runScript(hiHero, ["haan ji", ...gateOk, "thoda"]);
    const res = step(warm.state, { type: "utterance", text: "seene mein dard ho raha hai" });
    expect(shouldOpenSafetyOverlay(warm.state, res.state)).toBe(true);
    expect(res.state.redFlag?.category).toBe("chest");
  });

  it("local transport runs with no network (offline L2)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    const transport = new LocalCallTransport();
    transport.connect();
    const r = runScript(hiHero, ["haan ji", ...gateOk, "thoda", "bas"]);
    expect(r.state.ended).toBe(true);
    transport.disconnect();
    fetchSpy.mockRestore();
  });
});