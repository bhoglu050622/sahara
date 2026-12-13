import "server-only";
import fs from "node:fs";
import { CAST, RECOVERY_14D, WEEK_METRICS } from "@/v4/contracts";
import { demoStorePath } from "./paths";

export interface V4DemoStore {
  version: 1;
  elderId: string;
  cast: typeof CAST;
  recovery14d: typeof RECOVERY_14D;
  weekMetrics: typeof WEEK_METRICS;
  resetAt: string;
}

export function readDemoStore(): V4DemoStore {
  const p = demoStorePath();
  if (!fs.existsSync(p)) return writeDemoStore();
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")) as V4DemoStore;
  } catch {
    return writeDemoStore();
  }
}

export function writeDemoStore(now = new Date()): V4DemoStore {
  const store: V4DemoStore = {
    version: 1,
    elderId: CAST.elder.id,
    cast: CAST,
    recovery14d: RECOVERY_14D,
    weekMetrics: WEEK_METRICS,
    resetAt: now.toISOString(),
  };
  fs.writeFileSync(demoStorePath(), `${JSON.stringify(store, null, 2)}\n`);
  return store;
}