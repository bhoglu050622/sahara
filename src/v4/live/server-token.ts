import "server-only";
import { getProviderConfig, reserveSpend } from "@/v4/runtime/providers";
import { readSettings } from "@/v4/server/settings";
import { LIVE_MODELS, LIVE_SESSION_CAP_MS, LIVE_WS_BASE, isLiveModel, lockedLiveSetup, type LiveModel } from "./config";

export type LiveTokenResult =
  | { available: true; token: string; model: LiveModel; wsUrl: string; expiresAt: string; sessionCapMs: number; lean: boolean }
  | { available: false; reason: "kill_switch" | "not_configured" | "spend_cap" | "provider_error"; message: string };

export function liveDisabled(): boolean {
  const flag = process.env.SAHARA_LIVE?.trim().toLowerCase();
  if (flag === "off" || flag === "0" || flag === "false") return true;
  try {
    return readSettings().killSwitches.video === true;
  } catch {
    return false;
  }
}

/** Mint a single-use ephemeral token locked to model + persona + tools. The API key never leaves the server. */
export async function mintLiveToken(requested: unknown, fetchImpl: typeof fetch = fetch, opts: { lean?: boolean } = {}): Promise<LiveTokenResult> {
  if (liveDisabled()) return { available: false, reason: "kill_switch", message: "Gemini Live is switched off." };
  const cfg = await getProviderConfig("gemini");
  const apiKey = cfg?.apiKey;
  if (!apiKey) return { available: false, reason: "not_configured", message: "Gemini key not configured." };
  if (!(await reserveSpend("gemini", 1))) return { available: false, reason: "spend_cap", message: "Daily Gemini cap reached." };

  const model: LiveModel = isLiveModel(requested) ? requested : LIVE_MODELS[0];
  const now = Date.now();
  const expiresAt = new Date(now + LIVE_SESSION_CAP_MS + 60_000).toISOString();
  const mint = (lean: boolean) =>
    fetchImpl("https://generativelanguage.googleapis.com/v1alpha/auth_tokens", {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        uses: 1,
        expireTime: expiresAt,
        newSessionExpireTime: new Date(now + 60_000).toISOString(),
        bidiGenerateContentSetup: lockedLiveSetup(model, { lean }),
      }),
      signal: AbortSignal.timeout(4_000),
      cache: "no-store",
    });
  try {
    let lean = opts.lean !== false;
    let res = await mint(lean);
    // If the API rejects the lean (thinkingBudget 0) setup, fall back to the default setup instead of losing Live.
    if (lean && res.status === 400) {
      lean = false;
      res = await mint(false);
    }
    if (!res.ok) return { available: false, reason: "provider_error", message: "Token request failed (" + res.status + ")." };
    const body = (await res.json()) as { name?: string };
    if (!body.name) return { available: false, reason: "provider_error", message: "Empty token." };
    return { available: true, token: body.name, model, wsUrl: LIVE_WS_BASE, expiresAt, sessionCapMs: LIVE_SESSION_CAP_MS, lean };
  } catch {
    return { available: false, reason: "provider_error", message: "Token request timed out." };
  }
}
