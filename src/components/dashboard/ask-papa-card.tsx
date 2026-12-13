"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { motion } from "motion/react";
import { useI18n } from "@/components/i18n-provider";
import { displaySalutation } from "@/lib/i18n/persona-display";
import { isLatinMarketingUi } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type AskResponse = {
  answer?: string;
  sources?: { kind: string }[];
  refused?: string;
};

export function AskPapaCard({ elderId, salutation }: { elderId: string; salutation: string }) {
  const { locale, pick } = useI18n();
  const en = isLatinMarketingUi(locale);
  const elderLabel = displaySalutation(locale, salutation);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [sourceCount, setSourceCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/v3/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          elderId,
          question: q,
          lang: en ? "en" : "hi",
        }),
      });
      const data = (await res.json()) as AskResponse;
      if (!res.ok) throw new Error(pick("Could not get an answer. Try again.", "जवाब नहीं मिला। फिर कोशिश करें।"));
      setAnswer(data.answer ?? "");
      setSourceCount(data.sources?.length ?? 0);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.article
      className="flex h-full flex-col rounded-2xl border border-[#2A2118]/10 bg-gradient-to-b from-white to-[#F6F0E6]/80 p-5 shadow-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.14, duration: 0.4 }}
    >
      <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1812]">
        {en ? `Ask about ${elderLabel}` : `${elderLabel} के बारे में पूछें`}
      </h2>
      <p className="mt-1 text-sm text-[#6B5C4E]">
        {pick("Grounded in recent calls — not medical advice.", "हाल की कॉल पर आधारित — चिकित्सा सलाह नहीं।")}
      </p>

      <form onSubmit={(e) => void submit(e)} className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="ask-papa-input">
          {en ? `Question about ${elderLabel}` : `${elderLabel} के बारे में सवाल`}
        </label>
        <input
          id="ask-papa-input"
          name="q"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          autoComplete="off"
          placeholder={
            en ? `How was ${elderLabel}'s week?` : `${elderLabel} का हफ़्ता कैसा रहा?`
          }
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#E8D8C4] bg-white px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0D7C66]"
        />
        <button
          type="submit"
          disabled={busy || question.trim().length < 2}
          aria-label={pick("Send question", "सवाल भेजें")}
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#0D7C66] text-white",
            "hover:bg-[#0a6b58] disabled:opacity-50",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7C66]",
          )}
        >
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />}
        </button>
      </form>

      {error ? <p className="mt-2 text-sm text-[#B42318]">{error}</p> : null}

      {answer ? (
        <motion.div
          className="mt-4 rounded-xl bg-white/90 p-3 text-sm leading-relaxed text-[#2A2118] ring-1 ring-[#2A2118]/8"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <p>{answer}</p>
          <p className="mt-2 text-xs text-[#6B5C4E]">
            {pick(
              sourceCount > 0
                ? `From ${sourceCount} recent call${sourceCount === 1 ? "" : "s"} · Sahara is not a doctor.`
                : "Sahara is not a doctor.",
              sourceCount > 0
                ? `${sourceCount} हाल की कॉल से · सहारा डॉक्टर नहीं है।`
                : "सहारा डॉक्टर नहीं है।",
            )}
          </p>
        </motion.div>
      ) : null}
    </motion.article>
  );
}