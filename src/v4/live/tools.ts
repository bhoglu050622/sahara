export type PainLevel = "kam" | "thoda" | "bahut";

export type LiveToolCall =
  | { id: string; name: "report_pain"; args: { level: PainLevel; where?: string } }
  | { id: string; name: "log_rep"; args: { n?: number } }
  | { id: string; name: "end_session"; args: { reason?: string } };

/** Gemini functionDeclarations (OpenAPI subset). */
export const SAHARA_LIVE_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "report_pain",
        description: "Papa ji reported pain, dizziness or discomfort, or looks unwell. Call immediately.",
        parameters: {
          type: "OBJECT",
          properties: {
            level: { type: "STRING", enum: ["kam", "thoda", "bahut"], description: "kam = mild, thoda = some, bahut = a lot" },
            where: { type: "STRING", description: "Body part, e.g. knee, shoulder" },
          },
          required: ["level"],
        },
      },
      {
        name: "log_rep",
        description: "Papa ji verbally confirmed he finished one arm raise and no [sensor] rep arrived.",
        parameters: { type: "OBJECT", properties: { n: { type: "INTEGER", description: "Rep number if he said it" } } },
      },
      {
        name: "end_session",
        description: "The set is complete or Papa ji wants to finish for today.",
        parameters: { type: "OBJECT", properties: { reason: { type: "STRING" } } },
      },
    ],
  },
] as const;

const PAIN = new Set<PainLevel>(["kam", "thoda", "bahut"]);

/** Validate raw Gemini functionCalls; unknown names are dropped. */
export function parseToolCalls(raw: unknown): LiveToolCall[] {
  if (!Array.isArray(raw)) return [];
  const out: LiveToolCall[] = [];
  for (const fc of raw) {
    if (!fc || typeof fc !== "object") continue;
    const f = fc as { id?: unknown; name?: unknown; args?: Record<string, unknown> };
    const id = typeof f.id === "string" ? f.id : "";
    const args = f.args ?? {};
    if (f.name === "report_pain") {
      const level = PAIN.has(args.level as PainLevel) ? (args.level as PainLevel) : "thoda";
      out.push({ id, name: "report_pain", args: { level, where: typeof args.where === "string" ? args.where.slice(0, 60) : undefined } });
    } else if (f.name === "log_rep") {
      out.push({ id, name: "log_rep", args: { n: typeof args.n === "number" ? Math.round(args.n) : undefined } });
    } else if (f.name === "end_session") {
      out.push({ id, name: "end_session", args: { reason: typeof args.reason === "string" ? args.reason.slice(0, 120) : undefined } });
    }
  }
  return out;
}
