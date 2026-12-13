import { afterEach, describe, expect, it, vi } from "vitest";

describe("llm-net classifyRisk", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_SAFETY_TIMEOUT_MS;
  });

  it("returns no risk in demo mode without fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { classifyRisk } = await import("@/lib/conversation/safety/llm-net");
    const result = await classifyRisk("seene mein dard", "hi");
    expect(result.risk).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("aborts when fetch exceeds GEMINI_SAFETY_TIMEOUT_MS", async () => {
    vi.doMock("@/lib/env", () => ({
      getSaharaEnv: () => ({ mode: "live" as const }),
      getGeminiSafetyTimeoutMs: () => 500,
    }));
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(
          () =>
            resolve({
              ok: true,
              json: async () => ({
                candidates: [{ content: { parts: [{ text: JSON.stringify({ risk: true, category: "chest", confidence: 0.9 }) }] } }],
              }),
            }),
          2000,
        );
        init?.signal?.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
          },
          { once: true },
        );
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    process.env.GEMINI_API_KEY = "test-key";
    const { classifyRisk } = await import("@/lib/conversation/safety/llm-net");
    const result = await classifyRisk("chest pain", "en-IN");
    expect(result.risk).toBe(false);
  });

  it("parses raise response when live and fetch succeeds", async () => {
    vi.doMock("@/lib/env", () => ({
      getSaharaEnv: () => ({ mode: "live" as const }),
      getGeminiSafetyTimeoutMs: () => 2500,
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ risk: true, category: "chest", confidence: 0.88 }) }] } }],
        }),
      })),
    );
    process.env.GEMINI_API_KEY = "test-key";
    const { classifyRisk } = await import("@/lib/conversation/safety/llm-net");
    const result = await classifyRisk("crushing chest pain", "en-IN");
    expect(result.risk).toBe(true);
    expect(result.category).toBe("chest");
  });
});