import { z } from "zod";

export const sandboxInterruptBody = z.object({
  utterance: z.string().min(1).max(500),
  lang: z.enum(["hi-IN", "en-IN", "pa-IN"]).default("hi-IN"),
  state: z.enum(["idle", "exercising", "paused_calm_check", "rescheduled", "language_switch"]).optional(),
  bargeInMs: z.number().min(0).max(60_000).optional(),
  channel: z.enum(["voice", "text", "quick_button"]).default("text"),
});

export type SandboxInterruptBody = z.infer<typeof sandboxInterruptBody>;