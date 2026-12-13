import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/v4/sandbox/interrupt/route";
import { clearEvents, recentEvents } from "@/v4/runtime/bus";

describe("POST /api/v4/sandbox/interrupt", () => {
  const origGemini = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    clearEvents();
    vi.stubEnv("GEMINI_API_KEY", "");
  });

  afterEach(() => {
    if (origGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = origGemini;
    vi.unstubAllEnvs();
  });

  it("returns offline-fallback without a Gemini key and publishes SSE events", async () => {
    const res = await POST(
      new Request("http://localhost:3100/api/v4/sandbox/interrupt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://127.0.0.1:3100",
          referer: "http://127.0.0.1:3100/app/index.html",
        },
        body: JSON.stringify({
          utterance: "Chakkar aa raha hai",
          lang: "hi-IN",
          channel: "quick_button",
          bargeInMs: 12,
        }),
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.mode).toBe("offline-fallback");
    expect(json.intent).toBe("halt_safety");
    expect(json.nextState).toBe("paused_calm_check");
    expect(json.reply).toMatch(/doctor nahi|डॉक्टर नहीं/i);

    const raw = JSON.stringify(json);
    expect(raw).not.toMatch(/apiKey|Bearer|sk-|x-goog-api-key/i);

    const types = recentEvents(10).map((e) => e.type);
    expect(types).toContain("guardrail.audit");
    expect(types).toContain("call.stop9");
    expect(types).toContain("whatsapp.queued");
  });

  it("rejects foreign origin", async () => {
    const res = await POST(
      new Request("http://localhost/api/v4/sandbox/interrupt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://evil.test",
        },
        body: JSON.stringify({ utterance: "test", lang: "hi-IN" }),
      }),
    );
    expect(res.status).toBe(403);
  });
});