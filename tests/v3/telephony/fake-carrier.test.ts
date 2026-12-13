import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readStore } from "@/lib/server/store";
import { reseedV3Canonical } from "@/v3/core/seed-v3";
import { DEMO_IDS } from "@/lib/auth/constants";
import { KEYS } from "@/v3/contracts";
import { clearTelephonyForTests } from "@/v3/telephony/persist";
import { clearInProcessTimersForTests } from "@/v3/telephony/schedules";
import { POST as fakeStart } from "@/app/api/v3/telephony/fake/start/route";
import { POST as fakeInput } from "@/app/api/v3/telephony/fake/[callId]/input/route";
import { runTelephonySchedules } from "@/v3/telephony/schedules";
import * as flow from "@/v3/domain/flow";

describe("fake carrier", () => {
  beforeAll(() => {
    reseedV3Canonical();
  });

  beforeEach(() => {
    clearTelephonyForTests();
    clearInProcessTimersForTests();
    vi.useRealTimers();
  });

  it("start → input responds quickly", async () => {
    const start = await fakeStart(
      new Request("http://localhost/api/v3/telephony/fake/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ elderId: DEMO_IDS.elder }),
      }),
    );
    const { callId } = (await start.json()) as { callId: string };
    const t0 = performance.now();
    const res = await fakeInput(
      new Request(`http://localhost/api/v3/telephony/fake/${callId}/input`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "dtmf", digit: KEYS.YES }),
      }),
      { params: Promise.resolve({ callId }) },
    );
    expect(performance.now() - t0).toBeLessThan(50);
    expect(res.status).toBe(200);
  });

  it("critical path: ring → 1 → exercise → 9 → calm timer → 1", async () => {
    const steps = vi.spyOn(flow, "stepFlow");
    steps.mockImplementation((s, i) => {
      if (i.type === "dtmf" && i.digit === KEYS.STOP) {
        return {
          next: { ...s, phase: "stopped", expect: "none" as const },
          say: [{ promptId: "stop.keypad", text: "stop" }],
          expect: "none" as const,
          events: [{ kind: "stop.keypad" as const }],
          timers: [{ name: "calm_check" as const, ms: 30_000 }],
          hangup: false,
        };
      }
      if (i.type === "timer" && i.name === "calm_check") {
        return {
          next: { ...s, phase: "ended" as const },
          say: [],
          expect: "none" as const,
          events: [{ kind: "calm.result" as const, data: { result: "fine" } }],
          timers: [],
          hangup: true,
        };
      }
      if (i.type === "dtmf" && i.digit === KEYS.YES) {
        return {
          next: { ...s, phase: "in_session" as const, expect: "yes_no" as const },
          say: [{ promptId: "exercise", text: "chaliye" }],
          expect: "yes_no" as const,
          events: [{ kind: "step.completed" as const }],
          timers: [],
          hangup: false,
        };
      }
      return {
        next: s,
        say: [],
        expect: s.expect,
        events: [],
        timers: [],
        hangup: false,
      };
    });

    const start = await fakeStart(
      new Request("http://localhost/api/v3/telephony/fake/start", {
        method: "POST",
        body: JSON.stringify({ elderId: DEMO_IDS.elder }),
      }),
    );
    const { callId } = (await start.json()) as { callId: string };
    const events = readStore().callEvents ?? [];
    expect(events.some((e) => e.kind === "call.ringing")).toBe(true);

    await fakeInput(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({ type: "answered" }),
      }),
      { params: Promise.resolve({ callId }) },
    );
    await fakeInput(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({ type: "dtmf", digit: KEYS.YES }),
      }),
      { params: Promise.resolve({ callId }) },
    );
    const stopped = await fakeInput(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({ type: "dtmf", digit: KEYS.STOP }),
      }),
      { params: Promise.resolve({ callId }) },
    );
    const stopBody = await stopped.json();
    expect(stopBody.next.phase).toBe("stopped");

    const due = new Date(Date.now() + 31_000).toISOString();
    await runTelephonySchedules(new Date(due));
    steps.mockRestore();
  });
});