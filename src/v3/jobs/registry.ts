import { randomUUID } from "node:crypto";
import type { JobRun } from "@/v3/contracts/ports";
import type { StoreData } from "@/lib/types";
import { isCallDue, schedulerTick } from "@/lib/server/call-scheduler";
import { tickEscalation } from "@/lib/server/escalation";
import { dateKey } from "@/lib/dates";
import { RETRY_AFTER_MS } from "@/v3/contracts";
import { refreshContextForElder } from "@/v3/context";
import { buildPhysioReport } from "@/v3/programs/physio-report";
import { ensureProgramsSeed } from "@/v3/programs/seed-programs";
import { resolvePlan } from "@/v3/domain/plan";
import { EXERCISE_LIBRARY } from "@/v3/programs/library";
import { getContext } from "@/v3/context";
import { startCall, deliverInput } from "@/v3/telephony";
import { onCallEvent } from "@/v3/messaging/subscriber";
import { runTelephonySchedules } from "@/v3/telephony/schedules";

export type JobContext = {
  data: StoreData;
  now: Date;
  record: (key: string, status: JobRun["status"], detail?: string) => JobRun;
  alreadyRan: (key: string) => boolean;
};

type JobFn = (ctx: JobContext) => Promise<void>;

function istHM(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .formatToParts(d)
    .reduce(
      (acc, p) => {
        if (p.type === "hour" || p.type === "minute") acc[p.type] = p.value;
        return acc;
      },
      {} as { hour?: string; minute?: string },
    );
  return `${parts.hour ?? "00"}:${parts.minute ?? "00"}`;
}

function jobKey(name: string, suffix: string) {
  return `${name}:${suffix}`;
}

const jobs: { name: string; run: JobFn }[] = [];

jobs.push({
  name: "context.refresh",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("context.refresh", suffix);
    if (ctx.alreadyRan(key)) return;
    const hm = istHM(ctx.now);
    const forced = process.env.SAHARA_JOBS_FORCE === "1";
    if (hm !== "05:30" && !forced) return;
    ensureProgramsSeed(ctx.data);
    for (const ext of Object.values(ctx.data.elderExt ?? {})) {
      await refreshContextForElder(ext.elderId, suffix);
    }
    ctx.record(key, "ok", "context refreshed");
  },
});

jobs.push({
  name: "plan.resolve",
  run: async (ctx) => {
    if (process.env.SAHARA_JOBS_THROW_TEST === "1") {
      throw new Error("job failed on purpose");
    }
    const today = dateKey(ctx.now);
    const key = jobKey("plan.resolve", today);
    if (ctx.alreadyRan(key)) return;
    ensureProgramsSeed(ctx.data);
    for (const elder of ctx.data.elders) {
      const ext = ctx.data.elderExt?.[elder.id];
      if (!ext) continue;
      const program = ctx.data.programs?.find((p) => p.id === ext.programId);
      const context = await getContext(elder.id, today);
      const plan = resolvePlan({
        elder: { id: elder.id, name: elder.name },
        ext,
        program,
        library: EXERCISE_LIBRARY,
        history: ctx.data.calls ?? [],
        pain: ctx.data.painScores ?? [],
        context,
        date: today,
      });
      ctx.data.callPlans = ctx.data.callPlans ?? [];
      const idx = ctx.data.callPlans.findIndex((p) => p.elderId === elder.id && p.date === today);
      if (idx >= 0) ctx.data.callPlans[idx] = plan;
      else ctx.data.callPlans.push(plan);
    }
    ctx.record(key, "ok", "plans resolved");
  },
});

jobs.push({
  name: "call.place",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("call.place", suffix);
    if (ctx.alreadyRan(key)) return;
    await schedulerTick(ctx.data, {
      now: ctx.now,
      dueOnly: isCallDue,
      placeCall: async (elder) => {
        await startCall(elder.id, "scheduled");
        return { placed: true };
      },
    });
    ctx.record(key, "ok", "call.place tick");
  },
});

jobs.push({
  name: "call.retry",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const pending = (ctx.data.calls ?? []).filter((c) => c.phase === "no_answer" && !c.endedAt);
    for (const call of pending) {
      const retryKey = `call.retry:${call.id}:${suffix}`;
      if (ctx.alreadyRan(retryKey)) continue;
      const started = Date.parse(call.startedAt);
      if (Number.isNaN(started)) continue;
      if (ctx.now.getTime() - started < RETRY_AFTER_MS) continue;
      const retried = (ctx.data.calls ?? []).some(
        (c) => c.elderId === call.elderId && c.reason === "retry" && c.startedAt > call.startedAt,
      );
      if (retried) continue;
      await startCall(call.elderId, "retry");
      ctx.record(retryKey, "ok", `retry for ${call.id}`);
    }
  },
});

jobs.push({
  name: "missedcall.callback",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("missedcall.callback", suffix);
    if (ctx.alreadyRan(key)) return;
    for (const req of ctx.data.missedCallRequests ?? []) {
      if (req.status !== "pending") continue;
      const at = Date.parse(req.receivedAt);
      if (ctx.now.getTime() - at < 20_000) continue;
      await startCall(req.elderId, "callback");
      req.status = "placed";
      req.callbackAt = ctx.now.toISOString();
    }
    ctx.record(key, "ok", "missed callbacks");
  },
});

jobs.push({
  name: "telephony.schedules",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("telephony.schedules", suffix);
    if (ctx.alreadyRan(key)) return;
    const ran = await runTelephonySchedules(ctx.now);
    ctx.record(key, "ok", `telephony schedules ran=${ran}`);
  },
});

jobs.push({
  name: "calm.timeout",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("calm.timeout", suffix);
    if (ctx.alreadyRan(key)) return;
    for (const call of ctx.data.calls ?? []) {
      if (call.phase !== "stopped" || call.calmResult) continue;
      const ended = call.endedAt ? Date.parse(call.endedAt) : Date.parse(call.startedAt);
      if (ctx.now.getTime() - ended < 30_000) continue;
      await deliverInput(call.id, { type: "timer", name: "calm_check" });
    }
    ctx.record(key, "ok", "calm timeouts");
  },
});

jobs.push({
  name: "escalation.tick",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("escalation.tick", suffix);
    if (ctx.alreadyRan(key)) return;
    await tickEscalation();
    ctx.record(key, "ok", "escalation");
  },
});

jobs.push({
  name: "medicine.followup",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("medicine.followup", suffix);
    if (ctx.alreadyRan(key)) return;
    void onCallEvent;
    ctx.record(key, "skipped", "medicine.followup stub (D)");
  },
});

jobs.push({
  name: "summary.weekly",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("summary.weekly", suffix);
    if (ctx.alreadyRan(key)) return;
    const day = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" }).format(ctx.now);
    const hm = istHM(ctx.now);
    if (day !== "Sun" || hm !== "19:00") return;
    ctx.record(key, "skipped", "summary.weekly stub (D)");
  },
});

jobs.push({
  name: "report.physio.weekly",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("report.physio.weekly", suffix);
    if (ctx.alreadyRan(key)) return;
    const day = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" }).format(ctx.now);
    const hm = istHM(ctx.now);
    if (day !== "Sun" || hm !== "18:00") return;
    ensureProgramsSeed(ctx.data);
    ctx.data.physioReports = ctx.data.physioReports ?? [];
    for (const program of ctx.data.programs ?? []) {
      const report = buildPhysioReport(ctx.data, program, program.week);
      const existing = ctx.data.physioReports.find((r) => r.id === report.id);
      if (!existing) ctx.data.physioReports.push(report);
    }
    ctx.record(key, "ok", "physio reports built");
  },
});

jobs.push({
  name: "memory.check.flag",
  run: async (ctx) => {
    const suffix = dateKey(ctx.now);
    const key = jobKey("memory.check.flag", suffix);
    if (ctx.alreadyRan(key)) return;
    ctx.record(key, "skipped", "memory.check.flag stub (B schedules step)");
  },
});

export const JOB_REGISTRY = jobs;

export function newJobRun(key: string, status: JobRun["status"], detail?: string, ranAt?: string): JobRun {
  return {
    id: randomUUID(),
    key,
    ranAt: ranAt ?? new Date().toISOString(),
    status,
    detail,
  };
}