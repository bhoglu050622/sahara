import type { Locale } from "@/lib/content/locales";
import { detect } from "@/lib/conversation/safety/detect";
import type { SafetyMatch } from "@/lib/conversation/safety/types";

export type SafetyProbeResult = {
  match: SafetyMatch | null;
  latencyMs: number;
};

/** Offline multilingual probe for judge mode (no network). */
export function runSafetyProbe(text: string, locale: Locale): SafetyProbeResult {
  const t0 =
    typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
  const match = detect(text.trim(), [], locale, { includeSharpPain: true, includeTier2: true });
  const t1 =
    typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
  return { match, latencyMs: Math.round((t1 - t0) * 100) / 100 };
}