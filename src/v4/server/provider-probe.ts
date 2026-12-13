import "server-only";
import type { ProviderId, WhatsAppConfig } from "@/v4/contracts";
import { probeTwilioAccount } from "@/lib/server/whatsapp/twilio";
import { getProviderConfig } from "@/v4/runtime/providers";
import { probeUrl } from "./ssrf";

export async function testProviderConnection(id: ProviderId): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const started = Date.now();
  const cfg = await getProviderConfig(id);
  if (!cfg) {
    return { ok: false, latencyMs: Date.now() - started, message: "Not configured" };
  }

  try {
    switch (id) {
      case "muse": {
        const m = cfg as { endpoint: string };
        return probeUrl(m.endpoint);
      }
      case "vobiz": {
        const v = cfg as { authId: string; authToken: string };
        return await probeVobiz(v.authId, v.authToken, started);
      }
      case "exotel":
        return { ok: true, latencyMs: Date.now() - started, message: "Credentials stored (Exotel probe skipped in demo-safe mode)" };
      case "sarvam":
        return await probeSarvam((cfg as { apiKey: string }).apiKey, started);
      case "gemini":
        return await probeGemini((cfg as { apiKey: string }).apiKey, started);
      case "wispr":
        return { ok: true, latencyMs: Date.now() - started, message: "Key stored (Wispr probe skipped)" };
      case "whatsapp": {
        const w = cfg as WhatsAppConfig;
        if (w.providerMode !== "meta" && w.accountSid && w.authToken) {
          return await probeTwilioAccount(w.accountSid, w.authToken, fetch, started);
        }
        if (!w.token || !w.phoneNumberId) {
          return { ok: false, latencyMs: Date.now() - started, message: "WhatsApp credentials incomplete" };
        }
        return await probeWhatsapp(w.token, w.phoneNumberId, started);
      }
      default:
        return { ok: false, latencyMs: Date.now() - started, message: "Unknown provider" };
    }
  } catch (e) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      message: e instanceof Error ? e.message : "probe_failed",
    };
  }
}

const PROBE_TIMEOUT_MS = 8000;

/** Authenticated Sarvam check: tiny Bulbul TTS request (a few characters of spend). */
async function probeSarvam(apiKey: string, started: number) {
  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": apiKey, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    body: JSON.stringify({ text: "नमस्ते", language_code: "hi-IN", model: "bulbul:v4-flash", speaker: "roopa_hi_companion" }),
  });
  const latencyMs = Date.now() - started;
  if (!res.ok) return { ok: false, latencyMs, message: "Sarvam HTTP " + res.status };
  const body = (await res.json()) as { audios?: string[] };
  return body.audios?.[0]
    ? { ok: true, latencyMs, message: "Sarvam Bulbul TTS live" }
    : { ok: false, latencyMs, message: "Sarvam returned no audio" };
}

/** Authenticated Gemini check against the configured model. */
async function probeGemini(apiKey: string, started: number) {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model, {
    headers: { "x-goog-api-key": apiKey },
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
  });
  const latencyMs = Date.now() - started;
  return res.ok
    ? { ok: true, latencyMs, message: "Gemini live (" + model + ")" }
    : { ok: false, latencyMs, message: "Gemini HTTP " + res.status + " (" + model + ")" };
}

/** Authenticated WhatsApp Cloud API check: read the phone number object. */
async function probeWhatsapp(token: string, phoneNumberId: string, started: number) {
  const res = await fetch("https://graph.facebook.com/v21.0/" + encodeURIComponent(phoneNumberId) + "?fields=display_phone_number", {
    headers: { Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
  });
  const latencyMs = Date.now() - started;
  return res.ok
    ? { ok: true, latencyMs, message: "WhatsApp Cloud API live" }
    : { ok: false, latencyMs, message: "WhatsApp HTTP " + res.status };
}

/** Authenticated Vobiz check: GET /api/v1/auth/me with X-Auth-ID / X-Auth-Token (no spend). */
async function probeVobiz(authId: string, authToken: string, started: number) {
  const res = await fetch("https://api.vobiz.ai/api/v1/auth/me", {
    headers: { "X-Auth-ID": authId, "X-Auth-Token": authToken },
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
  });
  const latencyMs = Date.now() - started;
  if (!res.ok) return { ok: false, latencyMs, message: "Vobiz HTTP " + res.status };
  const body = (await res.json().catch(() => ({}))) as { enabled?: boolean; concurrent_calls_limit?: number };
  return body.enabled === false
    ? { ok: false, latencyMs, message: "Vobiz account disabled" }
    : { ok: true, latencyMs, message: "Vobiz authenticated (concurrent calls: " + (body.concurrent_calls_limit ?? "?") + ")" };
}
