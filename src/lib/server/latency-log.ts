import fs from "node:fs";
import path from "node:path";
import { latencySummary, type LatencySummary } from "@/lib/voice/latency-stats";

function dataDir(): string {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  if (process.env.VERCEL) return path.join("/tmp", "sahara");
  return path.join(process.cwd(), "data");
}

export function latencyLogPath(): string {
  return path.join(dataDir(), "latency.jsonl");
}

export type LatencyRecord = {
  ts: string;
  voiceToVoiceMs: number;
  source?: "browser" | "browser-l1" | "gateway";
};

export function appendLatencyRecord(record: Omit<LatencyRecord, "ts">): void {
  const line: LatencyRecord = { ts: new Date().toISOString(), ...record };
  const file = latencyLogPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(line)}\n`, "utf8");
}

export function readLatencySamples(limit = 200): number[] {
  const file = latencyLogPath();
  if (!fs.existsSync(file)) return [];
  const rows = fs
    .readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .slice(-limit);
  const out: number[] = [];
  for (const row of rows) {
    try {
      const j = JSON.parse(row) as { voiceToVoiceMs?: number };
      if (typeof j.voiceToVoiceMs === "number") out.push(j.voiceToVoiceMs);
    } catch {
      /* skip corrupt line */
    }
  }
  return out;
}

export function summarizeStoredLatency(window = 50): LatencySummary {
  return latencySummary(readLatencySamples(window * 4), window);
}