import { describe, expect, it } from "vitest";
import {
  CALM_CHECK_SECONDS,
  classifyUtterance,
  reduceSandboxState,
  pickFallbackReply,
  initialSandboxState,
} from "../../../public/app/v4-safety-machine.mjs";

describe("v4 judge sandbox safety machine", () => {
  it("classifies pain, dizziness, reschedule, and Punjabi switch", () => {
    expect(classifyUtterance("Ruk jao, ghutne mein tez dard hai").intent).toBe("halt_safety");
    expect(classifyUtterance("Chakkar aa raha hai").intent).toBe("halt_safety");
    expect(classifyUtterance("Aaj mann nahi hai, kal karenge").intent).toBe("reschedule");
    expect(classifyUtterance("Punjabi mein bolo").intent).toBe("language_punjabi");
    expect(classifyUtterance("bilkul theek lag raha hai").intent).toBe("none");
  });

  it("halt moves to calm check with alerts", () => {
    const out = reduceSandboxState("exercising", {
      intent: "halt_safety",
      utterance: "dard hai",
    });
    expect(out.state).toBe("paused_calm_check");
    expect(out.calmSecondsLeft).toBe(CALM_CHECK_SECONDS);
    expect(out.alertPhysio).toBe(true);
    expect(out.alertWhatsapp).toBe(true);
    expect(out.replyKey).toBe("halt_safety");
  });

  it("reschedule and language switch states", () => {
    expect(
      reduceSandboxState("exercising", { intent: "reschedule", utterance: "kal" }).state,
    ).toBe("rescheduled");
    expect(
      reduceSandboxState("exercising", {
        intent: "language_punjabi",
        utterance: "Punjabi mein bolo",
      }).state,
    ).toBe("language_switch");
  });

  it("fallback replies stay non-diagnostic", () => {
    const hi = pickFallbackReply("halt_safety", "hi");
    expect(hi).toMatch(/doctor nahi|डॉक्टर नहीं/i);
    expect(initialSandboxState()).toBe("idle");
  });
});