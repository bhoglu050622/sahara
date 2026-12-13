#!/usr/bin/env node
/**
 * Print voice_to_voice_ms count, p50, p90 over the last 50 turns (data/latency.jsonl).
 */
import fs from "node:fs";
import path from "node:path";

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
const file = path.join(dataDir, "latency.jsonl");

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, rank))];
}

function readSamples() {
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
  const out = [];
  for (const line of lines) {
    try {
      const j = JSON.parse(line);
      if (typeof j.voiceToVoiceMs === "number") out.push(j.voiceToVoiceMs);
    } catch {
      /* skip */
    }
  }
  return out.slice(-50);
}

const samples = readSamples();
const sorted = [...samples].sort((a, b) => a - b);
const count = sorted.length;
const p50 = percentile(sorted, 50);
const p90 = percentile(sorted, 90);

console.log(`voice_to_voice_ms (last ${Math.min(50, count)} turns): count=${count} p50=${p50} p90=${p90}`);
if (count === 0) {
  console.log(`(no rows in ${file})`);
  process.exit(0);
}