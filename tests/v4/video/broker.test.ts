import { afterEach, describe, expect, it, vi } from "vitest";
import { clearEvents, recentEvents } from "@/v4/runtime/bus";
import {
  createVideoSession,
  parseMuseSessionResponse,
  responseContainsSecrets,
  type BrokerDeps,
} from "@/v4/video/broker";

afterEach(() => {
  clearEvents();
  vi.unstubAllEnvs();
});

function mockDeps(overrides: Partial<BrokerDeps> = {}): BrokerDeps {
  return {
    isKilled: vi.fn().mockResolvedValue(false),
    getProviderMode: vi.fn().mockResolvedValue("demo"),
    getModeSync: vi.fn().mockReturnValue("demo"),
    getProviderConfig: vi.fn().mockResolvedValue(null),
    reserveSpend: vi.fn().mockResolvedValue(true),
    fetch: vi.fn(),
    publishEvent: vi.fn((input) => ({
      ...input,
      id: "evt-test",
      ts: new Date().toISOString(),
      demo: true,
    })),
    randomId: () => "session-test",
    ...overrides,
  };
}

describe("video session broker", () => {
  it("returns demo when global mode is demo", async () => {
    const deps = mockDeps();
    const res = await createVideoSession({ lang: "hi" }, deps);
    expect(res.mode).toBe("demo");
    if (res.mode === "demo") expect(res.reason).toBe("demo_mode");
    expect(deps.publishEvent).toHaveBeenCalled();
  });

  it("returns spend_cap when reserveSpend fails", async () => {
    const deps = mockDeps({
      getModeSync: vi.fn().mockReturnValue("live"),
      getProviderMode: vi.fn().mockResolvedValue("live"),
      getProviderConfig: vi.fn().mockResolvedValue({
        apiKey: "k",
        agentId: "a",
        endpoint: "https://api.muse.example/v1/sessions",
      }),
      reserveSpend: vi.fn().mockResolvedValue(false),
    });
    const res = await createVideoSession({ lang: "hi" }, deps);
    expect(res).toEqual({ mode: "demo", sessionId: "session-test", reason: "spend_cap" });
  });

  it("returns kill_switch when video is killed", async () => {
    const deps = mockDeps({
      isKilled: vi.fn().mockResolvedValue(true),
      getModeSync: vi.fn().mockReturnValue("live"),
      getProviderMode: vi.fn().mockResolvedValue("live"),
    });
    const res = await createVideoSession({ lang: "hi" }, deps);
    expect(res).toEqual({ mode: "demo", sessionId: "session-test", reason: "kill_switch" });
  });

  it("creates live session with mocked muse fetch", async () => {
    const secret = "sk-test-muse-key-12345";
    const deps = mockDeps({
      getModeSync: vi.fn().mockReturnValue("live"),
      getProviderMode: vi.fn().mockResolvedValue("live"),
      getProviderConfig: vi.fn().mockResolvedValue({
        apiKey: secret,
        agentId: "agent-demo",
        endpoint: "https://api.muse.example/v1/sessions",
      }),
      fetch: vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            embedUrl: "https://embed.muse.example/s/abc",
            token: "public-token",
            sessionId: "live-1",
            expiresAt: "2030-01-01T00:00:00.000Z",
          }),
          { status: 200 },
        ),
      ),
    });

    const res = await createVideoSession({ lang: "en" }, deps);
    expect(res.mode).toBe("live");
    if (res.mode === "live") {
      expect(res.embedUrl).toContain("embed.muse.example");
      expect(res.token).toBe("public-token");
    }
    expect(responseContainsSecrets(res, [secret])).toBe(false);
    expect(JSON.stringify(res)).not.toContain(secret);
  });

  it("falls back to provider_error when muse responds badly", async () => {
    const deps = mockDeps({
      getModeSync: vi.fn().mockReturnValue("live"),
      getProviderMode: vi.fn().mockResolvedValue("live"),
      getProviderConfig: vi.fn().mockResolvedValue({
        apiKey: "k",
        agentId: "a",
        endpoint: "https://api.muse.example/v1/sessions",
      }),
      fetch: vi.fn().mockResolvedValue(new Response("nope", { status: 500 })),
    });
    const res = await createVideoSession({ lang: "pa" }, deps);
    expect(res).toMatchObject({ mode: "demo", reason: "provider_error" });
  });

  it("parses alternate muse field names", () => {
    const parsed = parseMuseSessionResponse(
      { embed_url: "https://x.test/e", session_token: "tok" },
      "fallback",
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.embedUrl).toBe("https://x.test/e");
      expect(parsed.token).toBe("tok");
    }
  });

  it("records session_started when using real publishEvent", async () => {
    const { publishEvent: realPublish } = await import("@/v4/runtime/bus");
    const deps = mockDeps({ publishEvent: realPublish });
    await createVideoSession({ lang: "hi" }, deps);
    expect(recentEvents(5).some((e) => e.type === "video.session_started")).toBe(true);
  });
});