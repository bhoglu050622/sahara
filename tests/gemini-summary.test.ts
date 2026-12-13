import { afterEach, describe, expect, it, vi } from "vitest";
import { summaryPassesBannedPhraseCheck } from "@/lib/server/summary-copy-guard";
import { buildGeminiPolishPayload } from "@/lib/server/provider-payloads";

describe("summary copy guard", () => {
  it("rejects diagnosis wording", () => {
    expect(summaryPassesBannedPhraseCheck("Papa needs treat for chest pain")).toBe(false);
    expect(summaryPassesBannedPhraseCheck("Papa ne aaj session kiya, dard kam.")).toBe(true);
  });
});

describe("polishSummary gemini", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_MODEL;
  });

  it("builds generateContent request with x-goog-api-key", () => {
    const wire = buildGeminiPolishPayload("template line", "gemini-3.5-flash-lite", "key-ref");
    expect(wire.url).toContain("gemini-3.5-flash-lite");
    expect(wire.headers["x-goog-api-key"]).toBe("key-ref");
    expect(wire.method).toBe("POST");
  });

  it("returns polished text on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: "Papa ne aaj ki kasrat poori ki.\nDard kam laga." }] } }],
        }),
      })),
    );
    process.env.GEMINI_API_KEY = "test-key";
    const { polishSummary } = await import("@/lib/server/providers");
    const out = await polishSummary("Papa ne session kiya.");
    expect(out).toContain("kasrat");
    expect(summaryPassesBannedPhraseCheck(out)).toBe(true);
  });

  it("falls back to template on 429", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 429, text: async () => "rate" })),
    );
    process.env.GEMINI_API_KEY = "test-key";
    const template = "Papa ne aaj ka session kiya.";
    const { polishSummary } = await import("@/lib/server/providers");
    const out = await polishSummary(template);
    expect(out).toBe(template);
  });

  it("falls back to template on timeout", async () => {
    vi.doMock("@/lib/env", async (importOriginal) => {
      const mod = await importOriginal<typeof import("@/lib/env")>();
      return {
        ...mod,
        getGeminiSafetyTimeoutMs: () => 100,
      };
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) =>
        new Promise((resolve, reject) => {
          const timer = setTimeout(
            () =>
              resolve({
                ok: true,
                json: async () => ({
                  candidates: [{ content: { parts: [{ text: "late" }] } }],
                }),
              }),
            500,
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
      ),
    );
    process.env.GEMINI_API_KEY = "test-key";
    const template = "Rohit ji — session complete.";
    const { polishSummary } = await import("@/lib/server/providers");
    const out = await polishSummary(template);
    expect(out).toBe(template);
  });
});