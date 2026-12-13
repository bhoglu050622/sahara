import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseProviderFields } from "@/v4/server/schemas";
import { resetSaharaEnvCache } from "@/lib/env";
import {
  TWILIO_WHATSAPP_TIMEOUT_MS,
  buildTwilioWhatsAppForm,
  probeTwilioAccount,
  resolveTwilioWhatsAppCreds,
  sendTwilioWhatsApp,
  toWhatsAppAddress,
  twilioBasicAuth,
} from "@/lib/server/whatsapp/twilio";

// Fake, obviously-not-real credentials. No test in this file touches the network.
const SID = "AC" + "0123456789abcdef".repeat(2);
const TOKEN = "unit-test-auth-token-0000";
const FROM = "whatsapp:+14155238886";
const creds = { accountSid: SID, authToken: TOKEN, from: FROM };

const okJson = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

describe("Twilio WhatsApp address + form formatting", () => {
  it("prefixes E.164 numbers with whatsapp: and normalises Indian 10-digit numbers", () => {
    expect(toWhatsAppAddress("+919876543210")).toBe("whatsapp:+919876543210");
    expect(toWhatsAppAddress("9876543210")).toBe("whatsapp:+919876543210");
    expect(toWhatsAppAddress("whatsapp:+919876543210")).toBe("whatsapp:+919876543210");
    expect(toWhatsAppAddress("+14155238886")).toBe(FROM);
  });

  it("builds From / To / Body with whatsapp: prefixes", () => {
    expect(buildTwilioWhatsAppForm("+919876543210", "Namaste", "+14155238886")).toEqual({
      From: FROM,
      To: "whatsapp:+919876543210",
      Body: "Namaste",
    });
  });
});

describe("sendTwilioWhatsApp (mocked fetch)", () => {
  it("POSTs form-encoded Messages.json with HTTP Basic auth", async () => {
    const f = okJson(201, { sid: "SM123", status: "queued" });
    const r = await sendTwilioWhatsApp("+919876543210", "Rohit did his walk", f as unknown as typeof fetch, creds);
    expect(r).toMatchObject({ ok: true, providerMessageId: "SM123", status: "queued" });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/" + SID + "/Messages.json");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Basic " + Buffer.from(SID + ":" + TOKEN).toString("base64"));
    expect(headers["Content-Type"]).toBe("application/x-www-form-urlencoded");
    const form = new URLSearchParams(String(init.body));
    expect(form.get("From")).toBe(FROM);
    expect(form.get("To")).toBe("whatsapp:+919876543210");
    expect(form.get("Body")).toBe("Rohit did his walk");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("gives Twilio up to 8 seconds so OTP sends do not falsely time out", () => {
    expect(TWILIO_WHATSAPP_TIMEOUT_MS).toBe(8_000);
  });

  it("returns ok:false with a trimmed error on HTTP failure and never leaks the token", async () => {
    const f = okJson(400, { code: 63015, message: "Channel Sandbox can only send messages to phone numbers that have joined" });
    const r = await sendTwilioWhatsApp("+919876543210", "x", f as unknown as typeof fetch, creds);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Twilio HTTP 400/);
    expect(JSON.stringify(r)).not.toContain(TOKEN);
  });

  it("returns ok:false on a network error or timeout", async () => {
    const f = vi.fn(async () => {
      throw new Error("aborted");
    });
    const r = await sendTwilioWhatsApp("+919876543210", "x", f as unknown as typeof fetch, creds);
    expect(r).toMatchObject({ ok: false, error: "Twilio WhatsApp send timed out or failed" });
  });

  it("refuses to call out when not configured", async () => {
    const f = vi.fn();
    const r = await sendTwilioWhatsApp("+919876543210", "x", f as unknown as typeof fetch, null);
    expect(r.ok).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("falls back to the default recipient when none is passed", async () => {
    const f = okJson(201, { sid: "SM9" });
    await sendTwilioWhatsApp("", "hi", f as unknown as typeof fetch, { ...creds, defaultRecipient: "+919876543210" });
    const init = (f.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(new URLSearchParams(String(init.body)).get("To")).toBe("whatsapp:+919876543210");
  });
});

describe("Test Connection probe (read-only)", () => {
  it("GETs Accounts/{sid}.json with Basic auth and sends no body", async () => {
    const f = okJson(200, { status: "active", type: "Trial" });
    const r = await probeTwilioAccount(SID, TOKEN, f as unknown as typeof fetch, Date.now() - 12);
    expect(r.ok).toBe(true);
    expect(r.message).toMatch(/authenticated.*active.*Trial/);
    expect(r.latencyMs).toBeGreaterThanOrEqual(12);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/" + SID + ".json");
    expect(init.method).toBe("GET");
    expect(init.body).toBeUndefined();
    expect((init.headers as Record<string, string>).Authorization).toBe(twilioBasicAuth(SID, TOKEN));
    expect(JSON.stringify(r)).not.toContain(TOKEN);
  });

  it("reports rejected credentials and suspended accounts", async () => {
    const bad = await probeTwilioAccount(SID, TOKEN, okJson(401, {}) as unknown as typeof fetch);
    expect(bad).toMatchObject({ ok: false, message: "Twilio HTTP 401" });
    const sus = await probeTwilioAccount(SID, TOKEN, okJson(200, { status: "suspended" }) as unknown as typeof fetch);
    expect(sus).toMatchObject({ ok: false, message: "Twilio account suspended" });
  });

  it("is what the admin test route uses for a Twilio WhatsApp vault entry", async () => {
    vi.resetModules();
    vi.doMock("@/v4/runtime/providers", () => ({
      getProviderConfig: async () => ({ providerMode: "twilio", accountSid: SID, authToken: TOKEN, fromNumber: FROM }),
    }));
    const f = okJson(200, { status: "active", type: "Trial" });
    vi.stubGlobal("fetch", f);
    const { testProviderConnection } = await import("@/v4/server/provider-probe");
    const r = await testProviderConnection("whatsapp");
    expect(r.ok).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/" + SID + ".json");
    expect(init.method).toBe("GET");
    vi.doUnmock("@/v4/runtime/providers");
    vi.unstubAllGlobals();
  });
});

describe("vault schema for whatsapp", () => {
  it("accepts Twilio fields and tags providerMode", () => {
    const f = parseProviderFields("whatsapp", {
      accountSid: SID,
      authToken: TOKEN,
      fromNumber: FROM,
      defaultRecipient: "+919876543210",
    });
    expect(f).toMatchObject({ providerMode: "twilio", accountSid: SID, fromNumber: FROM, defaultRecipient: "+919876543210" });
  });

  it("still accepts Meta Cloud API fields", () => {
    const f = parseProviderFields("whatsapp", { token: "meta-token-12345", phoneNumberId: "1234567890" });
    expect(f).toMatchObject({ providerMode: "meta", phoneNumberId: "1234567890" });
  });

  it("rejects malformed Twilio fields", () => {
    expect(() => parseProviderFields("whatsapp", { accountSid: "ACshort", authToken: TOKEN, fromNumber: FROM })).toThrow();
    expect(() => parseProviderFields("whatsapp", { accountSid: SID, authToken: TOKEN, fromNumber: "14155238886" })).toThrow();
    expect(() => parseProviderFields("whatsapp", { accountSid: SID, authToken: TOKEN, fromNumber: FROM, defaultRecipient: "9876543210" })).toThrow();
  });
});

describe("sendWhatsApp via Twilio (env creds, mocked fetch)", () => {
  const keys = ["SAHARA_MODE", "SAHARA_ALLOWED_PHONES", "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM"] as const;
  const saved: Record<string, string | undefined> = {};
  beforeEach(() => {
    for (const k of keys) saved[k] = process.env[k];
    process.env.SAHARA_MODE = "live";
    process.env.SAHARA_ALLOWED_PHONES = "+919876543210";
    process.env.TWILIO_ACCOUNT_SID = SID;
    process.env.TWILIO_AUTH_TOKEN = TOKEN;
    process.env.TWILIO_WHATSAPP_FROM = "+14155238886";
    resetSaharaEnvCache();
  });
  afterEach(() => {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    vi.unstubAllGlobals();
    resetSaharaEnvCache();
  });

  it("resolves env creds with a whatsapp: from", () => {
    expect(resolveTwilioWhatsAppCreds()).toMatchObject({ accountSid: SID, from: FROM });
  });

  it("sends through Twilio on the happy path", async () => {
    const f = okJson(201, { sid: "SMabc", status: "queued" });
    vi.stubGlobal("fetch", f);
    const { sendWhatsApp, whatsappProvider } = await import("@/lib/server/providers");
    expect(whatsappProvider()).toBe("twilio");
    const r = await sendWhatsApp("+919876543210", "hello");
    expect(r).toMatchObject({ provider: "twilio", status: "sent", providerMessageId: "SMabc" });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("falls back to the simulated on-screen preview when Twilio fails", async () => {
    const f = okJson(500, { message: "boom" });
    vi.stubGlobal("fetch", f);
    const { sendWhatsApp } = await import("@/lib/server/providers");
    const r = await sendWhatsApp("+919876543210", "hello");
    expect(r.status).toBe("simulated");
    expect(r.provider).toBe("mock");
    expect(r.error).toMatch(/Twilio HTTP 500/);
  });

  it("never calls Twilio for a number that is not allow-listed", async () => {
    const f = okJson(201, { sid: "SMx" });
    vi.stubGlobal("fetch", f);
    const { sendWhatsApp } = await import("@/lib/server/providers");
    const r = await sendWhatsApp("+919999999999", "hello");
    expect(r.status).toBe("failed");
    expect(f).not.toHaveBeenCalled();
  });

  it("v3 delivery picks the twilio mode in live mode", async () => {
    const { resolveWhatsAppMode } = await import("@/v3/messaging/delivery");
    expect(resolveWhatsAppMode()).toBe("twilio");
  });
});
