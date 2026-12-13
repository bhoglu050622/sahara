import "server-only";

/** Voice / STT / TTS / LLM provider HTTP budget (stage demo). */
export const PROVIDER_FETCH_VOICE_MS = 2_500;

/** Muse.ai video session broker budget. */
export const PROVIDER_FETCH_VIDEO_MS = 3_000;

/** @deprecated use PROVIDER_FETCH_VOICE_MS */
export const PROVIDER_TIMEOUT_VOICE_MS = PROVIDER_FETCH_VOICE_MS;

/** @deprecated use PROVIDER_FETCH_VIDEO_MS */
export const PROVIDER_TIMEOUT_MUSE_MS = PROVIDER_FETCH_VIDEO_MS;

export class ProviderFetchTimeoutError extends Error {
  constructor(label = "fetch_timeout") {
    super(label);
    this.name = "ProviderFetchTimeoutError";
  }
}

export type FetchWithTimeoutInit = RequestInit & { timeoutMs?: number; label?: string };

/**
 * fetch() with an AbortSignal deadline. Rejects with ProviderFetchTimeoutError on timeout.
 */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: FetchWithTimeoutInit = {},
): Promise<Response> {
  const { timeoutMs = PROVIDER_FETCH_VOICE_MS, label, signal: outer, ...rest } = init;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  outer?.addEventListener("abort", onAbort, { once: true });
  try {
    return await fetch(input, { ...rest, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) {
      throw new ProviderFetchTimeoutError(label ?? "fetch_timeout");
    }
    throw err;
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", onAbort);
  }
}