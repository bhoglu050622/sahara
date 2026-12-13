import { beforeEach, describe, expect, it } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { readStore, resetStore, updateStore } from "@/lib/server/store";
import { DEMO_IDS } from "@/lib/auth/constants";
import { POST as postInternalSession, GET as getCallContext } from "@/app/api/internal/sessions/route";

describe("voice gateway internal API", () => {
  beforeEach(() => {
    resetStore();
    updateStore(() => buildSeedData());
    process.env.SAHARA_ADMIN_TOKEN = "gw-test-admin";
  });

  it("returns elder call context for the gateway", async () => {
    const req = new Request(`http://localhost/api/internal/sessions?elderId=${DEMO_IDS.elder}`, {
      headers: { "x-sahara-admin-token": "gw-test-admin" },
    });
    const res = await getCallContext(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.context.elderId).toBe(DEMO_IDS.elder);
    expect(body.context.salutation).toBe("Papa ji");
  });

  it("posts phone sessions idempotently by call id", async () => {
    const payload = {
      callId: "pstn-call-1",
      elderId: DEMO_IDS.elder,
      session: {
        status: "incomplete",
        startedAt: "2026-12-10T02:00:00.000Z",
        endedAt: "2026-12-10T02:05:00.000Z",
        exercisesDone: 1,
        exercisesTotal: 4,
        painBefore: null,
        painAfter: null,
        redFlag: null,
        keypadUsed: false,
        transcript: [],
        concerns: ["Call beech mein kat gaya."],
      },
    };
    const req = new Request("http://localhost/api/internal/sessions", {
      method: "POST",
      headers: { "content-type": "application/json", "x-sahara-admin-token": "gw-test-admin" },
      body: JSON.stringify(payload),
    });
    const first = await postInternalSession(req);
    expect(first.status).toBe(201);
    const again = await postInternalSession(
      new Request("http://localhost/api/internal/sessions", {
        method: "POST",
        headers: { "content-type": "application/json", "x-sahara-admin-token": "gw-test-admin" },
        body: JSON.stringify(payload),
      }),
    );
    expect(again.status).toBe(200);
    const store = readStore();
    expect(store.sessions.filter((s) => s.id === "pstn-call-1")).toHaveLength(1);
    expect(store.sessions.find((s) => s.id === "pstn-call-1")?.status).toBe("incomplete");
    expect(store.sessions.find((s) => s.id === "pstn-call-1")?.source).toBe("phone");
  });

  it("accepts the exact payload shape posted by the voice gateway runner", async () => {
    const payload = {
      callId: "gw-browser-99",
      elderId: DEMO_IDS.elder,
      session: {
        status: "stopped",
        routine: "standard",
        painBefore: "low",
        painAfter: null,
        exercisesDone: 0,
        exercisesTotal: 4,
        exercises: [],
        redFlag: {
          category: "chest",
          term: "seene",
          quote: "seene mein dard",
        },
        concerns: [],
        tomorrowConfirmed: null,
        keypadUsed: false,
        startedAt: "2026-12-10T03:00:00.000Z",
        endedAt: "2026-12-10T03:02:00.000Z",
        transcript: [
          { speaker: "elder", text: "seene mein dard", at: 1200, via: "voice" },
          { speaker: "sahara", text: "rukiye", alt: "रुकिए", at: 1200 },
        ],
      },
    };
    const res = await postInternalSession(
      new Request("http://localhost/api/internal/sessions", {
        method: "POST",
        headers: { "content-type": "application/json", "x-sahara-admin-token": "gw-test-admin" },
        body: JSON.stringify(payload),
      }),
    );
    expect(res.status).toBe(201);
  });

  it("posts tier-1 gateway alerts", async () => {
    const { POST: postAlert } = await import("@/app/api/internal/alerts/route");
    const res = await postAlert(
      new Request("http://localhost/api/internal/alerts", {
        method: "POST",
        headers: { "content-type": "application/json", "x-sahara-admin-token": "gw-test-admin" },
        body: JSON.stringify({
          elderId: DEMO_IDS.elder,
          sessionId: "gw-alert-1",
          severity: "urgent",
          reason: "Red flag: chest",
          quote: "seene mein dard",
          category: "chest",
        }),
      }),
    );
    expect(res.status).toBe(201);
  });

  it("accepts the gateway's session payload including its IST date (live run returned 422)", async () => {
    const payload = {
      callId: "browser-l1-date",
      elderId: DEMO_IDS.elder,
      session: {
        status: "stopped",
        date: "2026-12-10",
        startedAt: "2026-12-10T02:00:00.000Z",
        endedAt: "2026-12-10T02:01:00.000Z",
        exercisesDone: 0,
        exercisesTotal: 4,
        painBefore: null,
        painAfter: null,
        redFlag: null,
        keypadUsed: false,
        transcript: [],
      },
    };
    const res = await postInternalSession(
      new Request("http://localhost/api/internal/sessions", {
        method: "POST",
        headers: { "content-type": "application/json", "x-sahara-admin-token": "gw-test-admin" },
        body: JSON.stringify(payload),
      }),
    );
    expect(res.status).toBe(201);
  });
});
