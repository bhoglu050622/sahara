"use client";

import { Loader2 } from "lucide-react";
import { useAppState } from "@/lib/client/use-app-state";
import { Transcript } from "@/components/transcript";
import { useI18n } from "@/components/i18n-provider";
import { STATUS_META } from "@/lib/labels";
import { cn } from "@/lib/utils";

function formatDay(date: string, locale: "hi" | "en") {
  const d = new Date(`${date}T12:00:00+05:30`);
  return d.toLocaleDateString(locale === "en" ? "en-IN" : "hi-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

export default function ElderHistoryPage() {
  const { data, loading } = useAppState();
  const { locale, pick } = useI18n();
  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-[#6B5C4E]">
        <Loader2 className="size-8 animate-spin" aria-label={pick("Loading", "लोड हो रहा है")} />
      </div>
    );
  }
  const sessions = data?.sessions?.slice(0, 10) ?? [];

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-semibold">{pick("Past sessions", "पिछली कसरत")}</h1>
      {!sessions.length && <p className="text-[#6B5C4E]">{pick("No sessions yet. Your first call will show here.", "अभी कोई कसरत नहीं। पहली कॉल के बाद यहाँ दिखेगी।")}</p>}
      {sessions.map((s) => {
        const meta = STATUS_META[s.status];
        return (
          <article key={s.id} className="rounded-2xl border border-[#E8D8C4] bg-white p-4">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              <span>{formatDay(s.date, locale)}</span>
              <span className={cn("rounded-md px-2 py-0.5 text-xs ring-1", meta.chip)}>{locale === "en" ? meta.en : meta.hi}</span>
              <span className="text-sm font-normal text-[#6B5C4E]">
                {s.exercisesDone}/{s.exercisesTotal} {pick("exercises", "कसरत")}
              </span>
            </p>
            <Transcript lines={s.transcript.slice(-6)} elderLabel={data?.elder?.salutation} autoScroll={false} className="mt-2 max-h-48 overflow-y-auto text-sm" />
          </article>
        );
      })}
    </div>
  );
}
