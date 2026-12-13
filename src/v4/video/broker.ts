import type { MuseConfig, VideoSessionRequest, VideoSessionResponse } from "@/v4/contracts";
import { CAST } from "@/v4/contracts";
import { publishEvent } from "@/v4/runtime/bus";
import { getModeSync, getProviderMode, isKilled } from "@/v4/runtime/mode";
import { getProviderConfig, reserveSpend } from "@/v4/runtime/providers";
import { fetchWithTimeout, PROVIDER_TIMEOUT_MUSE_MS } from "@/v4/server/fetch-with-timeout";
import { isPublicHttpsUrl } from "@/v4/video/ssrf";

export type MuseFetchResult =
  | { ok: true; embedUrl: string; token: string; sessionId: string; expiresAt: string }
  | { ok: false };

export function parseMuseSessionResponse(
  body: unknown,
  fallbackSessionId: string,
): MuseFetchResult {
  if (!body || typeof body !== "object") return { ok: false };
  const data = body as Record<string, unknown>;
  const embedUrl =
    (typeof data.embedUrl === "string" && data.embedUrl) ||
    (typeof data.embed_url === "string" && data.embed_url) ||
    (typeof data.url === "string" && data.url) ||
    "";
  const token =
    (typeof data.token === "string" && data.token) ||
    (typeof data.session_token === "string" && data.session_token) ||
    "";
  const sessionId =
    (typeof data.sessionId === "string" && data.sessionId) ||
    (typeof data.session_id === "string" && data.session_id) ||
    (typeof data.id === "string" && data.id) ||
    fallbackSessionId;
  const expiresAt =
    (typeof data.expiresAt === "string" && data.expiresAt) ||
    (typeof data.expires_at === "string" && data.expires_at) ||
    new Date(Date.now() + 60 * 60_000).toISOString();
  if (!embedUrl || !token) return { ok: false };
  return { ok: true, embedUrl, token, sessionId, expiresAt };
}

export type BrokerDeps = {
  isKilled: typeof isKilled;
  getProviderMode: typeof getProviderMode;
  getModeSync: typeof getModeSync;
  getProviderConfig: typeof getProviderConfig;
  reserveSpend: typeof reserveSpend;
  fetch: typeof fetch;
  publishEvent: typeof publishEvent;
  randomId: () => string;
};

const defaultDeps: BrokerDeps = {
  isKilled,
  getProviderMode,
  getModeSync,
  getProviderConfig,
  reserveSpend,
  fetch,
  publishEvent,
  randomId: () => crypto.randomUUID(),
};

export async function createVideoSession(
  input: VideoSessionRequest,
  deps: BrokerDeps = defaultDeps,
): Promise<VideoSessionResponse> {
  const elderId = input.elderId ?? CAST.elder.id;
  const sessionId = deps.randomId();

  const publishStarted = (mode: "live" | "demo", reason?: string) => {
    deps.publishEvent({
      type: "video.session_started",
      source: "video_call",
      elderId,
      payload: { sessionId, lang: input.lang, mode, reason },
    });
  };

  if (await deps.isKilled("video")) {
    const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "kill_switch" };
    publishStarted("demo", "kill_switch");
    return res;
  }

  const museMode = await deps.getProviderMode("muse");
  if (deps.getModeSync() !== "live" || museMode !== "live") {
    const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "demo_mode" };
    publishStarted("demo", "demo_mode");
    return res;
  }

  const config = (await deps.getProviderConfig("muse")) as MuseConfig | null;
  if (!config?.apiKey || !config.agentId || !config.endpoint) {
    const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "not_configured" };
    publishStarted("demo", "not_configured");
    return res;
  }

  if (!(await deps.reserveSpend("muse", 1))) {
    const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "spend_cap" };
    publishStarted("demo", "spend_cap");
    return res;
  }

  if (!isPublicHttpsUrl(config.endpoint)) {
    const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "provider_error" };
    publishStarted("demo", "provider_error");
    return res;
  }

  try {
  const response = await (async () => {
    const museInit = {
      method: "POST" as const,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        agent_id: config.agentId,
        agentId: config.agentId,
        elder_id: elderId,
        lang: input.lang,
      }),
    };
    if (deps.fetch === fetch) {
      return fetchWithTimeout(config.endpoint, { ...museInit, timeoutMs: PROVIDER_TIMEOUT_MUSE_MS });
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MUSE_MS);
    try {
      return await deps.fetch(config.endpoint, { ...museInit, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  })();

    if (!response.ok) {
      const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "provider_error" };
      publishStarted("demo", "provider_error");
      return res;
    }

    const json: unknown = await response.json();
    const parsed = parseMuseSessionResponse(json, sessionId);
    if (!parsed.ok) {
      const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "provider_error" };
      publishStarted("demo", "provider_error");
      return res;
    }

    const live: VideoSessionResponse = {
      mode: "live",
      sessionId: parsed.sessionId,
      embedUrl: parsed.embedUrl,
      token: parsed.token,
      expiresAt: parsed.expiresAt,
    };
    publishStarted("live");
    return live;
  } catch {
    const res: VideoSessionResponse = { mode: "demo", sessionId, reason: "provider_error" };
    publishStarted("demo", "provider_error");
    return res;
  }
}

/** @internal tests — ensure serialized responses never leak vault material. */
export function responseContainsSecrets(
  response: VideoSessionResponse,
  secrets: string[],
): boolean {
  const text = JSON.stringify(response);
  return secrets.some((s) => s.length > 4 && text.includes(s));
}