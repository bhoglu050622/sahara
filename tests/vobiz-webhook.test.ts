import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCallAttempt, getCallAttempt, resetCallAttemptsForTests } from "@/lib/server/call-attempts";
import { processVobizStatusWebhook } from "@/lib/server/vobiz/webhook";

function signV3(url: string, token: string): Record<string, string> {
  const base = new URL(url);
  const baseUrl = `${base.protocol}//${base.host}${base.pathname}`;
  const nonce = "12345678901234567890";
  const sig = createHmac("sha256", token).update(`${baseUrl}.${nonce}`).digest("base64");
  return {
    "x-vobiz-signature-v3": sig,
    "x-vobiz-signature-v3-nonce": nonce,
  };
}

describe("Vobiz status webhooks", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetCallAttemptsForTests();
  });

  it("maps Ring to ringing state", async () => {
    await createCallAttempt({ id: "call-a", elderId: "e1", toE164: "+9198", attemptNumber: 1, vobizCallUuid: "uuid-a" });
    const r = await processVobizStatusWebhook({ Event: "Ring", CallUUID: "uuid-a", CallStatus: "ringing" });
    expect(r.state).toBe("ringing");
    expect(getCallAttempt("call-a")?.state).toBe("ringing");
  });

  it("answer route rejects missing signature in live mode", async () => {
    vi.stubEnv("SAHARA_MODE", "live");
    vi.stubEnv("VOBIZ_AUTH_TOKEN", "secret-token-32chars-minimum!!");
    const { POST } = await import("@/app/api/webhooks/vobiz/answer/route");
    const res = await POST(
      new Request("http://x/api/webhooks/vobiz/answer?callId=c1&elderId=e1&attempt=1", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: "Event=StartApp&CallUUID=u1",
      }),
    );
    expect(res.status).toBe(401);
  });

  it("answer route returns stream XML when signature verifies", async () => {
    vi.stubEnv("VOBIZ_AUTH_TOKEN", "secret-token-32chars-minimum!!");
    vi.stubEnv("GATEWAY_PUBLIC_WSS_URL", "wss://gw.example");
    const url = "http://x/api/webhooks/vobiz/answer?callId=c1&elderId=e1&attempt=1";
    const headers = signV3(url, "secret-token-32chars-minimum!!");
    const { POST } = await import("@/app/api/webhooks/vobiz/answer/route");
    const res = await POST(
      new Request(url, {
        method: "POST",
        headers: { ...headers, "content-type": "application/x-www-form-urlencoded" },
        body: "Event=StartApp&CallUUID=u1",
      }),
    );
    expect(res.status).toBe(200);
    const xml = await res.text();
    expect(xml).toContain("<Stream");
    expect(xml).toContain("wss://gw.example/vobiz");
  });
});