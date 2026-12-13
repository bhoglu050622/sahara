import type { Locale } from "@/lib/content/locales";
import { detect } from "@/lib/conversation/safety/detect";
import { classifyRisk } from "@/lib/conversation/safety/llm-net";
import type { SafetyMatch } from "@/lib/conversation/safety/types";
import { getSaharaEnv } from "@/lib/env";

/** Live voice gateway / internal STT path: lexicon first, then raise-only LLM net. */
export async function detectWithLlmRaise(
  text: string,
  nbest: string[] = [],
  locale: Locale = "hi",
  opts: { includeSharpPain?: boolean; includeTier2?: boolean } = {},
): Promise<SafetyMatch | null> {
  const lex = detect(text, nbest, locale, { includeSharpPain: true, includeTier2: true, ...opts });
  if (lex) return lex;
  if (getSaharaEnv().mode !== "live") return null;

  for (const raw of [text, ...nbest].filter(Boolean)) {
    const llm = await classifyRisk(raw, locale);
    if (llm.risk && llm.category) {
      return {
        tier: 1,
        category: llm.category,
        term: "llm-net",
        quote: raw,
        confidence: llm.confidence,
        needsConfirm: llm.confidence < 0.75,
        locale,
      };
    }
  }
  return null;
}