import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { normalizeIndianPhone } from "@/lib/validation";
import { getSaharaEnv } from "@/lib/env";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE, DEMO_OTP } from "./constants";
import { getSessionSecret } from "./session";
import { redis } from "@/lib/server/remote-store";
import { enforceRateLimit } from "@/lib/server/ratelimit";
const OTP_TTL_MS = 5 * 60_000;
const LOCK_AFTER_WRONG_ATTEMPTS = 4;
const TWILIO_SANDBOX_JOIN_HINT =
  'Send "join <your-sandbox-code>" to your Twilio WhatsApp Sandbox number (shown in Twilio Console > Messaging > Try it out > WhatsApp), or sign in with an allowlisted number.';
const TWILIO_NOT_JOINED_CODES = new Set([63015, 63016, 21608, 21211]);

export type OtpChallenge = {
  codeHash: string;
  expiresAt: number;
  attempts: number;
};

export type OtpChannel = "whatsapp" | "sms" | "on_screen";

export type IssueOtpResult = {
  ok?: true;
  phone: string;
  demoCode?: string;
  /** Set only when neither WhatsApp nor SMS could deliver; the user enters it from the screen. */
  verificationCode?: string;
  channel?: OtpChannel;
  expiresInSec?: number;
  message: string;
};

export type VerifyOtpResult = { ok: true } | { ok: false; status: 401 | 429; error: string };

export class OtpRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OtpRateLimitError";
  }
}

export class OtpDeliveryError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 422) {
    super(message);
    this.name = "OtpDeliveryError";
    this.code = code;
    this.status = status;
  }
}

const memChallenges = new Map<string, OtpChallenge>();

export function normalizePhone(input: string): string {
  const indian = normalizeIndianPhone(input);
  if (indian) return indian;
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (input.startsWith("+")) return `+${digits}`;
  return `+${digits}`;
}

function redisPrefix(): string {
  return process.env.SAHARA_REDIS_PREFIX || "sahara:v1";
}

function phoneHmac(phone: string): string {
  return createHmac("sha256", getSessionSecret()).update(`otp-phone:${phone}`).digest("hex");
}

function hashOtpCode(phone: string, code: string): string {
  return createHmac("sha256", getSessionSecret()).update(`otp-code:${phone}:${code}`).digest("hex");
}

function isDemoPhone(phone: string): boolean {
  return phone === DEMO_ELDER_PHONE || phone === DEMO_FAMILY_PHONE;
}

type EffectiveModes = { appLive: boolean; whatsappLive: boolean };

async function readEffectiveModes(): Promise<EffectiveModes> {
  if (getSaharaEnv().mode !== "live") return { appLive: false, whatsappLive: false };
  try {
    const { readSettings } = await import("@/v4/server/settings");
    const s = readSettings();
    const appLive = s.mode === "live";
    const whatsappLive = appLive && !s.killSwitches.whatsapp && s.providerModes.whatsapp === "live";
    return { appLive, whatsappLive };
  } catch {
    return { appLive: true, whatsappLive: true };
  }
}

function compareDigest(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

function otpStorageKey(phone: string): string {
  return `${redisPrefix()}:otp:${phoneHmac(phone)}`;
}

async function redisGetString(key: string): Promise<string | null> {
  const r = redis();
  if (!r) return null;
  const v = await r.get<string>(key);
  return v == null ? null : String(v);
}

async function redisSetString(key: string, value: string, ttlSec: number): Promise<void> {
  const r = redis();
  if (!r) return;
  await r.set(key, value, { ex: ttlSec });
}

async function redisDelKey(key: string): Promise<void> {
  const r = redis();
  if (!r) return;
  await r.del(key);
}

async function loadChallenge(phone: string): Promise<OtpChallenge | null> {
  const r = redis();
  if (r) {
    const raw = await redisGetString(otpStorageKey(phone));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as OtpChallenge;
    } catch {
      return null;
    }
  }
  return memChallenges.get(phone) ?? null;
}

async function saveChallenge(phone: string, ch: OtpChallenge): Promise<void> {
  const r = redis();
  if (r) {
    const ttl = Math.max(1, Math.ceil((ch.expiresAt - Date.now()) / 1000));
    await redisSetString(otpStorageKey(phone), JSON.stringify(ch), ttl);
    return;
  }
  memChallenges.set(phone, ch);
}

async function clearChallenge(phone: string): Promise<void> {
  const r = redis();
  if (r) await redisDelKey(otpStorageKey(phone));
  else memChallenges.delete(phone);
}

async function checkSendRateLimit(phone: string, ip: string): Promise<void> {
  const ipKey = createHash("sha256").update(ip || "unknown").digest("hex").slice(0, 16);
  const [phoneRl, ipRl] = await Promise.all([
    enforceRateLimit("otp-phone-10m", phoneHmac(phone)),
    enforceRateLimit("otp-ip-hour", ipKey),
  ]);
  if (!phoneRl.ok || !ipRl.ok) {
    throw new OtpRateLimitError("Too many OTP requests. Try again later.");
  }
}

function parseTwilioErrorCode(errorText: string): number | null {
  const m = errorText.match(/"code"\s*:\s*(\d+)/) ?? errorText.match(/\bcode[=:]\s*(\d+)/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

function classifyWhatsAppOtpFailure(errorText: string): OtpDeliveryError {
  const code = parseTwilioErrorCode(errorText);
  if (code != null && TWILIO_NOT_JOINED_CODES.has(code)) {
    return new OtpDeliveryError(
      "whatsapp_not_joined",
      `${TWILIO_SANDBOX_JOIN_HINT} (Twilio error ${code}).`,
    );
  }
  if (code === 63007 || code === 21654 || /63007|21654|Could not find a Channel/i.test(errorText)) {
    return new OtpDeliveryError(
      "whatsapp_sender_mismatch",
      "The WhatsApp sender number in /admin is not this Twilio account's Sandbox number. Update TWILIO_WHATSAPP_FROM / the From number (Twilio error 63007 or 21654).",
    );
  }
  if (/not on SAHARA_ALLOWED_PHONES|phone_not_allowed|allowlist/i.test(errorText)) {
    return new OtpDeliveryError(
      "phone_not_allowlisted",
      "This number is not on the live allow-list. Add it in /admin under Allowed phones, or use the Twilio Sandbox.",
    );
  }
  return new OtpDeliveryError(
    "whatsapp_send_failed",
    "Could not deliver the OTP on WhatsApp. Check Twilio Sandbox join status or allow-list settings.",
  );
}

async function logOtpDelivery(
  phone: string,
  channel: "whatsapp" | "none" | "skipped",
  status: "sent" | "failed" | "skipped",
  extra?: { errorCode?: string; errorMessage?: string },
): Promise<void> {
  try {
    const { appendOtpDeliveryLog, maskPhoneForLog } = await import("@/v4/server/otp-delivery-log");
    appendOtpDeliveryLog({
      phoneMasked: maskPhoneForLog(phone),
      channel,
      status,
      ...extra,
    });
  } catch {
    /* logging must not block OTP */
  }
}

async function deliverOtpLiveWhatsApp(phone: string, code: string): Promise<void> {
  const { isPhoneOnLiveAllowlist } = await import("@/v4/server/allowlist");
  if (!isPhoneOnLiveAllowlist(phone)) {
    await logOtpDelivery(phone, "whatsapp", "failed", {
      errorCode: "phone_not_allowlisted",
      errorMessage: "Recipient not on live allow-list",
    });
    throw new OtpDeliveryError(
      "phone_not_allowlisted",
      "This number is not on the live allow-list. Add it in /admin (Allowed phones) before sending OTP.",
    );
  }

  const body = `Your Sahara sign-in code is ${code}. Valid for 5 minutes.`;
  const { whatsappProvider } = await import("@/lib/server/providers");
  const provider = whatsappProvider();

  if (provider === "mock") {
    await logOtpDelivery(phone, "skipped", "skipped", { errorCode: "whatsapp_not_configured" });
    throw new OtpDeliveryError(
      "whatsapp_not_configured",
      "WhatsApp is not configured for live OTP delivery. Set Twilio or Meta credentials in /admin.",
    );
  }

  if (provider === "twilio") {
    const { sendTwilioWhatsApp } = await import("@/lib/server/whatsapp/twilio");
    const sent = await sendTwilioWhatsApp(phone, body);
    if (!sent.ok) {
      // Sanitized: status + Twilio error code only (no phone, body or secrets).
      console.error("[otp] twilio whatsapp_send_failed", { httpStatus: sent.httpStatus ?? null, twilioCode: sent.twilioCode ?? null });
      const deliveryErr = classifyWhatsAppOtpFailure(sent.error ?? "");
      await logOtpDelivery(phone, "whatsapp", "failed", {
        errorCode: deliveryErr.code,
        errorMessage: deliveryErr.message,
      });
      throw deliveryErr;
    }
    await logOtpDelivery(phone, "whatsapp", "sent");
    return;
  }

  const { sendMetaWhatsApp, metaWhatsAppConfigured } = await import("@/lib/server/whatsapp/client");
  if (!metaWhatsAppConfigured()) {
    await logOtpDelivery(phone, "skipped", "failed", { errorCode: "whatsapp_not_configured" });
    throw new OtpDeliveryError("whatsapp_not_configured", "Meta WhatsApp is not configured for live OTP.");
  }
  const sent = await sendMetaWhatsApp(phone, body, { kind: "summary" });
  if (!sent.ok) {
    await logOtpDelivery(phone, "whatsapp", "failed", {
      errorCode: "whatsapp_send_failed",
      errorMessage: sent.error ?? "Meta send failed",
    });
    throw new OtpDeliveryError("whatsapp_send_failed", sent.error ?? "WhatsApp OTP delivery failed.");
  }
  await logOtpDelivery(phone, "whatsapp", "sent");
}

function randomSixDigitCode(): string {
  return String(randomInt(100_000, 1_000_000));
}

function clientIpFromRequest(req?: Request): string {
  if (!req) return "unknown";
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Issues a pending OTP challenge (5 min, HMAC-stored code). */
export async function issueOtp(phoneInput: string, req?: Request): Promise<IssueOtpResult> {
  const phone = normalizePhone(phoneInput);
  await checkSendRateLimit(phone, clientIpFromRequest(req));

  const { appLive, whatsappLive } = await readEffectiveModes();
  const demoRuntime = !appLive;
  const code = demoRuntime && isDemoPhone(phone) ? DEMO_OTP : randomSixDigitCode();

  let channel: OtpChannel = "on_screen";
  if (whatsappLive) {
    try {
      await deliverOtpLiveWhatsApp(phone, code);
      channel = "whatsapp";
    } catch (e) {
      const reason = e instanceof OtpDeliveryError ? e.code : "whatsapp_error";
      const smsOk = await tryDeliverOtpSms(phone, code);
      if (smsOk) {
        channel = "sms";
        console.info("[otp] fallback sms", { reason });
      } else {
        channel = "on_screen";
        console.info("[otp] fallback on_screen", { reason });
      }
    }
  } else if (appLive) {
    await logOtpDelivery(phone, "skipped", "skipped", { errorCode: "whatsapp_demo_mode" });
    channel = "on_screen";
  }

  await saveChallenge(phone, {
    codeHash: hashOtpCode(phone, code),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  });

  const expiresInSec = Math.round(OTP_TTL_MS / 1000);

  if (demoRuntime) {
    return {
      ok: true,
      phone,
      demoCode: code,
      verificationCode: code,
      channel: "on_screen",
      expiresInSec,
      message: "Use the 6-digit code shown on screen.",
    };
  }

  if (channel === "on_screen") {
    return {
      ok: true,
      phone,
      channel,
      verificationCode: code,
      expiresInSec,
      message: "Use the 6-digit verification code shown on screen.",
    };
  }

  return {
    ok: true,
    phone,
    channel,
    expiresInSec,
    message: channel === "sms" ? "A 6-digit code was sent by SMS." : "A 6-digit code was sent on WhatsApp.",
  };
}

/** Plain Twilio SMS fallback (allow-listed numbers only, 3 s budget). Never throws. */
async function tryDeliverOtpSms(phone: string, code: string): Promise<boolean> {
  try {
    const sid = (process.env.TWILIO_ACCOUNT_SID ?? "").trim();
    const token = (process.env.TWILIO_AUTH_TOKEN ?? "").trim();
    const fromRaw = (process.env.TWILIO_SMS_FROM ?? process.env.TWILIO_WHATSAPP_FROM ?? "").trim();
    const from = fromRaw.replace(/^whatsapp:/i, "");
    if (!sid || !token || !from) return false;
    const { isPhoneOnLiveAllowlist } = await import("@/v4/server/allowlist");
    if (!isPhoneOnLiveAllowlist(phone)) return false;
    const res = await fetch(
      "https://api.twilio.com/2010-04-01/Accounts/" + encodeURIComponent(sid) + "/Messages.json",
      {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(sid + ":" + token).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: from,
          To: phone,
          Body: "Your Sahara sign-in code is " + code + ". Valid for 5 minutes.",
        }).toString(),
        signal: AbortSignal.timeout(3_000),
      },
    );
    if (!res.ok) {
      let twilioCode: number | null = null;
      try {
        const c = (JSON.parse(await res.text()) as { code?: unknown }).code;
        if (typeof c === "number") twilioCode = c;
      } catch {
        /* ignore */
      }
      console.error("[otp] twilio sms_send_failed", { httpStatus: res.status, twilioCode });
      return false;
    }
    return true;
  } catch {
    console.error("[otp] twilio sms_send_failed", { httpStatus: 0 });
    return false;
  }
}

/** Verifies an OTP; consumes the challenge on success. */
export async function verifyOtp(phoneInput: string, otp: string): Promise<VerifyOtpResult> {
  const phone = normalizePhone(phoneInput);
  const clean = otp.replace(/\D/g, "");
  if (clean.length !== 6) return { ok: false, status: 401, error: "Invalid OTP" };

  const { appLive } = await readEffectiveModes();
  if (!appLive && isDemoPhone(phone) && clean === DEMO_OTP) {
    await clearChallenge(phone);
    return { ok: true };
  }

  const ch = await loadChallenge(phone);
  if (!ch) return { ok: false, status: 401, error: "Invalid OTP" };
  if (ch.expiresAt <= Date.now()) {
    await clearChallenge(phone);
    return { ok: false, status: 401, error: "Invalid OTP" };
  }
  if (ch.attempts >= LOCK_AFTER_WRONG_ATTEMPTS) {
    return { ok: false, status: 429, error: "Too many attempts. Request a new OTP." };
  }

  if (!compareDigest(ch.codeHash, hashOtpCode(phone, clean))) {
    ch.attempts += 1;
    await saveChallenge(phone, ch);
    if (ch.attempts >= LOCK_AFTER_WRONG_ATTEMPTS) {
      return { ok: false, status: 429, error: "Too many attempts. Request a new OTP." };
    }
    return { ok: false, status: 401, error: "Invalid OTP" };
  }

  await clearChallenge(phone);
  return { ok: true };
}

/** @deprecated Use issueOtp */
export async function sendMockOtp(phone: string, req?: Request): Promise<IssueOtpResult> {
  return issueOtp(phone, req);
}

/** @deprecated Use verifyOtp */
export async function verifyMockOtp(phone: string, otp: string): Promise<boolean> {
  const r = await verifyOtp(phone, otp);
  return r.ok;
}

/** Clears in-memory OTP state (tests only). */
export function resetOtpStateForTests(): void {
  memChallenges.clear();
}