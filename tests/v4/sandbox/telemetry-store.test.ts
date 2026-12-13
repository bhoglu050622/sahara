import { describe, expect, it } from "vitest";
import {
  createTelemetryStore,
  TELEMETRY_RING_MAX,
} from "../../../public/app/telemetry-store.mjs";

describe("telemetry store", () => {
  it("keeps a ring buffer of 8 SSE rows", () => {
    const store = createTelemetryStore();
    for (let i = 0; i < 12; i++) {
      store.pushSseEvent({
        type: "guardrail.audit",
        ts: `2026-12-12T10:00:${String(i).padStart(2, "0")}Z`,
        summary: `row-${i}`,
      });
    }
    const rows = store.recentSseEvents();
    expect(rows.length).toBe(TELEMETRY_RING_MAX);
    expect(rows[0].summary).toBe("row-11");
    expect(rows[7].summary).toBe("row-4");
  });

  it("averages barge-in and voice-turn latency samples", () => {
    const store = createTelemetryStore();
    store.recordBargeIn(10);
    store.recordBargeIn(30);
    store.recordVoiceTurn(100);
    store.recordVoiceTurn(200);
    store.recordStop9(42);
    const snap = store.snapshot(null);
    expect(snap.bargeInMs).toBe(20);
    expect(snap.voiceTurnMs).toBe(150);
    expect(snap.stop9Ms).toBe(42);
    expect(snap.poseFps).toBeNull();
  });
});