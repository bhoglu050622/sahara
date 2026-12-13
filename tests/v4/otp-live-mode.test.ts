import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { issueOtp, resetOtpStateForTests, verifyOtp } from "@/lib/auth/otp";
import { resetOtpDeliveryLogForTests } from "@/v4/server/otp-delivery-log";
import { resetSaharaEnvCache } from "@/lib/env";
import { clearStoreSlotsForTests } from "@/lib/server/store";
import { resetRateLimitsForTests } from "@/lib/server/ratelimit";

vi.mock("@/lib/server/whatsapp/twilio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/whatsapp/twilio")>();
  return {
    ...actual,
    sendTwilioWhatsApp: vi.fn(),
    twilioWhatsAppConfigured: vi.fn(() => true),
    resolveTwilioWhatsAppCreds: vi.fn(() => ({
      accountSid: "ACtest-fixture-sid-not-real",
      authToken: "secret-token-not-logged",
      from: "whatsapp:+14155238886",
    })),
  };
});

vi.mock("@/lib/server/providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/providers")>();
  return {
    ...actual,
    whatsappProvider: vi.fn(() => "twilio" as const),
  };
});

const dirs: string[] = [];
function freshEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-otp-live-"));
  dirs.push(dir);
  process.env.DATA_DIR = dir;
  const v4dir = path.join(dir, "v4");
  fs.mkdirSync(v4dir, { recursive: true });
  fs.writeFileSync(
    path.join(v4dir, "settings.json"),
    JSON.stringify({
      mode: "live",
      providerModes: {
        sarvam: "live",
        wispr: "live",
        muse: "live",
        exotel: "live",
        vobiz: "live",
        gemini: "live",
        whatsapp: "live",
      },
      killSwitches: { calls: false, tts: false, video: false, whatsapp: false },
      allowedPhones: ["+919876543210"],
      spendCaps: {},
    }),
  );
  clearStoreSlotsForTests();
}

describe("OTP live mode", () => {
  const prevMode = process.env.SAHARA_MODE;
  const prevAllowed = process.env.SAHARA_ALLOWED_PHONES;
  const prevData = process.env.DATA_DIR;

  beforeEach(() => {
    resetOtpStateForTests();
    resetOtpDeliveryLogForTests();
    resetRateLimitsForTests();
    resetSaharaEnvCache();
    process.env.SAHARA_MODE = "live";
    process.env.SAHARA_ALLOWED_PHONES = "+919876543210";
    freshEnv();
  });

  afterEach(() => {
    vi.clearAllMocks();
    if (prevMode === undefined) delete process.env.SAHARA_MODE;
    else process.env.SAHARA_MODE = prevMode;
    if (prevAllowed === undefined) delete process.env.SAHARA_ALLOWED_PHONES;
    else process.env.SAHARA_ALLOWED_PHONES = prevAllowed;
    if (prevData === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevData;
    for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
    clearStoreSlotsForTests();
    resetSaharaEnvCache();
  });

  it("never includes demoCode when app mode is live", async () => {
    const { sendTwilioWhatsApp } = await import("@/lib/server/whatsapp/twilio");
    vi.mocked(sendTwilioWhatsApp).mockResolvedValue({
      ok: true,
      providerMessageId: "SM1",
      request: { url: "", form: {} },
    });
    const result = await issueOtp("+919876543210");
    expect(result.demoCode).toBeUndefined();
    expect(result.phone).toBe("+919876543210");
  });

  it("still returns demoCode in demo mode", async () => {
    process.env.SAHARA_MODE = "demo";
    resetSaharaEnvCache();
    const result = await issueOtp("+919811122233");
    expect(result.demoCode).toMatch(/^\d{6}$/);
  });

  it("falls back to an on-screen code when Twilio rejects the WhatsApp send", async () => {
    const { sendTwilioWhatsApp } = await import("@/lib/server/whatsapp/twilio");
    vi.mocked(sendTwilioWhatsApp).mockResolvedValue({
      ok: false,
      error: 'Twilio HTTP 400 {"code":21654,"message":"ContentSid Required"}',
      request: { url: "", form: {} },
    });
    const result = await issueOtp("+919876543210");
    expect(result.channel).toBe("on_screen");
    expect(result.verificationCode).toMatch(/^\d{6}$/);
    expect(await verifyOtp("+919876543210", result.verificationCode!)).toEqual({ ok: true });
  });

  it("falls back to an on-screen code when number is not on the list", async () => {
    const result = await issueOtp("+919900011122");
    expect(result.channel).toBe("on_screen");
    expect(result.verificationCode).toMatch(/^\d{6}$/);
  });
});