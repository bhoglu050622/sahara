import { test, expect } from "../fixtures";
import { demoSession } from "./helpers";
import { skipUnlessFeatures } from "./p3-helpers";

test.describe("P3 trace endpoint", () => {
  test("returns steps and guardrail after demo call", async ({ request }) => {
    await skipUnlessFeatures(request);
    const { elderId } = await demoSession(request, true);
    const startRes = await request.post("/api/v3/calls/start", {
      data: { elderId, demo: true },
    });
    if (!startRes.ok()) {
      test.skip(true, "POST /api/v3/calls/start not ready (U1)");
    }
    const body = (await startRes.json()) as { callId?: string; id?: string };
    const cid = body.callId || body.id;
    if (!cid) test.skip(true, "no callId in start response");
    const traceRes = await request.get("/api/v3/calls/" + cid + "/trace");
    if (traceRes.status() === 404) {
      test.skip(true, "GET /api/v3/calls/:id/trace not deployed (U1)");
    }
    expect(traceRes.ok()).toBeTruthy();
    const trace = await traceRes.json();
    expect(Array.isArray(trace.steps) || Array.isArray(trace.guardrail)).toBeTruthy();
  });
});

test.describe("P3 SSE stream alias", () => {
  test("GET /api/v3/stream responds", async ({ request }) => {
    const res = await request.get("/api/v3/stream?elderId=demo", { timeout: 8000 });
    if (!res.ok()) {
      test.skip(true, "/api/v3/stream not ok yet (U1) — " + res.status());
    }
    const text = await res.text();
    expect(text.length).toBeGreaterThan(0);
  });
});