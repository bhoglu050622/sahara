import type { P3AiMeta } from "@/v3/contracts/p3";

export function geminiModelName(): string | undefined {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function withAiTiming<T extends object>(
  started: number,
  body: T,
  ai: Omit<P3AiMeta, "latencyMs">,
): T & { ai: P3AiMeta } {
  return {
    ...body,
    ai: { ...ai, latencyMs: Math.max(0, Date.now() - started) },
  };
}