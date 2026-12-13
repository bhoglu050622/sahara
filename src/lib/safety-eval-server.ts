import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { SafetyEvalReport } from "./safety-eval-report";

const EVAL_PATH = join(process.cwd(), "public/safety-eval.json");

export function loadSafetyEvalReport(): SafetyEvalReport {
  const raw = readFileSync(EVAL_PATH, "utf8");
  return JSON.parse(raw) as SafetyEvalReport;
}