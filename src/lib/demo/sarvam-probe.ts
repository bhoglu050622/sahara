export type SarvamProbe = {
  ok: boolean;
  detail: string;
};

/**
 * Cheap authenticated Sarvam check that spends no credit.
 * Sarvam has no public balance endpoint, so we send an empty TTS request:
 * a valid key gets 400 invalid_request_error (nothing synthesised, nothing billed),
 * a bad key gets 403, an empty balance gets 402.
 */
const TTS_URL = "https://api.sarvam.ai/text-to-speech";
const CACHE_MS = 60_000;
let cache: { at: number; key: string; value: SarvamProbe } | null = null;

export function resetSarvamProbeCache() {
  cache = null;
}

export async function probeSarvamApi(
  apiKey: string | undefined,
  timeoutMs = 8000,
): Promise<SarvamProbe> {
  const key = apiKey?.trim() ?? "";
  if (!key) {
    return { ok: false, detail: "Sarvam API key missing" };
  }
  if (cache && cache.key === key && Date.now() - cache.at < CACHE_MS) return cache.value;
  let value: SarvamProbe;
  try {
    const res = await fetch(TTS_URL, {
      method: "POST",
      headers: { "api-subscription-key": key, "content-type": "application/json" },
      body: JSON.stringify({ inputs: [], target_language_code: "hi-IN" }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 400 || res.status === 422 || res.ok) {
      value = { ok: true, detail: "Sarvam reachable (key accepted)" };
    } else if (res.status === 429) {
      value = { ok: true, detail: "Sarvam reachable (rate limited right now)" };
    } else if (res.status === 402) {
      value = { ok: false, detail: "Sarvam credits exhausted" };
    } else if (res.status === 403 || res.status === 401) {
      value = { ok: false, detail: `Sarvam key rejected (HTTP ${res.status})` };
    } else {
      value = { ok: false, detail: `Sarvam API HTTP ${res.status}` };
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    value = { ok: false, detail: `Sarvam unreachable: ${msg}` };
  }
  cache = { at: Date.now(), key, value };
  return value;
}
