import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/v4/events/route";
import { clearEvents, publishEvent, recentEvents } from "@/v4/runtime/bus";
import { CAST } from "@/v4/contracts";

describe("v4 SSE and events", () => {
  it("allows loopback origin host mismatch (127.0.0.1 vs localhost)", async () => {
    const res = await POST(
      new Request("http://localhost:3100/api/v4/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://127.0.0.1:3100",
          referer: "http://127.0.0.1:3100/app/live",
        },
        body: JSON.stringify({
          type: "guardrail.audit",
          source: "system",
          elderId: CAST.elder.id,
          payload: { note: "loopback-ok" },
        }),
      }),
    );
    expect(res.status).toBe(200);
  });

  it("rejects foreign origin", async () => {
    const res = await POST(
      new Request("http://localhost/api/v4/events", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://attacker.test" },
        body: JSON.stringify({
          type: "guardrail.audit",
          source: "system",
          elderId: CAST.elder.id,
          payload: {},
        }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it("rejects invalid event payloads", async () => {
    const res = await POST(
      new Request("http://localhost/api/v4/events", {
        method: "POST",
        headers: { "Content-Type": "application/json", origin: "http://localhost" },
        body: JSON.stringify({ type: "not-a-type" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("publishEvent never includes secrets in recent buffer", () => {
    clearEvents();
    publishEvent({
      type: "guardrail.audit",
      source: "system",
      elderId: CAST.elder.id,
      payload: { note: "stop-9 ok", latencyMs: 120 },
    });
    const raw = JSON.stringify(recentEvents(5));
    expect(raw).not.toMatch(/apiKey|Bearer|sk-/i);
  });
});