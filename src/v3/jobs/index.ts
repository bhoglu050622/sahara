import type { JobRun } from "@/v3/contracts/ports";
import { readStore, updateStore } from "@/lib/server/store";
import { JOB_REGISTRY, newJobRun, type JobContext } from "@/v3/jobs/registry";
import { now } from "@/v3/context/now";

function makeCtx(data: ReturnType<typeof readStore>, at: Date, sink: JobRun[]): JobContext {
  const ranKeys = new Set((data.jobs ?? []).map((j) => j.key));
  return {
    data,
    now: at,
    record(key, status, detail) {
      const run = newJobRun(key, status, detail, at.toISOString());
      data.jobs = data.jobs ?? [];
      data.jobs.push(run);
      sink.push(run);
      ranKeys.add(key);
      const over = data.jobs.length - 200;
      if (over > 0) data.jobs.splice(0, over);
      return run;
    },
    alreadyRan(key) {
      return ranKeys.has(key);
    },
  };
}

export async function runDueJobs(at: Date = now()): Promise<JobRun[]> {
  const results: JobRun[] = [];
  for (const job of JOB_REGISTRY) {
    const batch: JobRun[] = [];
    try {
      const data = readStore();
      const ctx = makeCtx(data, at, batch);
      await job.run(ctx);
      updateStore((d) => d);
      results.push(...batch);
    } catch (err) {
      updateStore((data) => {
        const key = `${job.name}:error:${at.toISOString().slice(0, 10)}`;
        const existing = data.jobs?.some((j) => j.key === key);
        if (!existing) {
          const run = newJobRun(key, "error", err instanceof Error ? err.message : String(err), at.toISOString());
          data.jobs = data.jobs ?? [];
          data.jobs.push(run);
          results.push(run);
        }
        return data;
      });
    }
  }
  return results;
}

export async function runJobByName(name: string, at: Date = now()): Promise<JobRun[]> {
  const job = JOB_REGISTRY.find((j) => j.name === name);
  if (!job) return [];
  const batch: JobRun[] = [];
  const data = readStore();
  const ctx = makeCtx(data, at, batch);
  await job.run(ctx);
  updateStore((d) => d);
  return batch;
}