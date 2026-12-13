import { afterEach, describe, expect, it, vi } from "vitest";
import { clearEvents } from "@/v4/runtime/bus";
import { createVideoSession, type BrokerDeps } from "@/v4/video/broker";
import { PROVIDER_FETCH_VIDEO_MS } from "@/v4/server/fetch-with-timeout";

afterEach(() => {
  clearEvents();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function mockDeps(overrides: Partial<BrokerDeps> = {}): BrokerDeps {
  return {
    isKilled: vi.fn().mockResolvedValue(false),
    getProviderMode: vi.fn().mockResolvedValue("live"),
    getModeSync: vi.fn().mockReturnValue("live"),
    getProviderConfig: vi.fn().mockResolvedValue({
      apiKey: "k",
      agentId: "a",
      endpoint: "https://api.muse.example/v1/sessions",
    }),
    reserveSpend: vi.fn().mockResolvedValue(true),
    fetch,
    publishEvent: vi.fn((input) => ({
      ...input,
      id: "evt",
      ts: new Date().toISOString(),
      demo: false,
    })),
    randomId: () => "sess-timeout",
    ...overrides,
  };
}

describe("Muse broker timeout fallback", () => {
  it("returns demo provider_error when muse fetch hangs", async () => {
    vi.useFakeTimers();
    const hanging = vi.fn((_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("aborted", "AbortError")),
          { once: true },
        );
      }),
    );
    vi.stubGlobal("fetch", hanging);

    const pending = createVideoSession({ lang: "hi" }, mockDeps());
    await vi.advanceTimersByTimeAsync(PROVIDER_FETCH_VIDEO_MS + 50);
    const res = await pending;

    expect(res).toEqual({ mode: "demo", sessionId: "sess-timeout", reason: "provider_error" });
    expect(hanging).toHaveBeenCalledOnce();
  });
});