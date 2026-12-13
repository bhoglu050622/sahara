import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchWithTimeout,
  ProviderFetchTimeoutError,
  PROVIDER_FETCH_VOICE_MS,
} from "@/v4/server/fetch-with-timeout";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("fetchWithTimeout", () => {
  it("rejects when the upstream never resolves", async () => {
    vi.useFakeTimers();
    const never = vi.fn((_url: RequestInfo, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("aborted", "AbortError")),
          { once: true },
        );
      }),
    );
    vi.stubGlobal("fetch", never);

    const pending = fetchWithTimeout("https://example.com/ping", { timeoutMs: 50 });
    const rejection = expect(pending).rejects.toBeInstanceOf(ProviderFetchTimeoutError);
    await vi.advanceTimersByTimeAsync(50);
    await rejection;
    expect(never).toHaveBeenCalledOnce();
  });

  it("uses the voice budget default", () => {
    expect(PROVIDER_FETCH_VOICE_MS).toBe(2500);
  });
});