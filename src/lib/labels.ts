import type { SessionStatus } from "@/lib/types";

export const STATUS_META: Record<SessionStatus, { hi: string; en: string; dot: string; chip: string }> = {
  completed: { hi: "पूरा", en: "Completed", dot: "bg-emerald-600", chip: "bg-emerald-100 text-emerald-900 ring-emerald-300" },
  stopped: { hi: "रोका गया", en: "Stopped", dot: "bg-red-600", chip: "bg-red-100 text-red-900 ring-red-300" },
  skipped: { hi: "छोड़ा", en: "Skipped", dot: "bg-amber-500", chip: "bg-amber-100 text-amber-950 ring-amber-300" },
  rescheduled: { hi: "बाद में", en: "Rescheduled", dot: "bg-sky-600", chip: "bg-sky-100 text-sky-950 ring-sky-300" },
  no_response: { hi: "जवाब नहीं", en: "No response", dot: "bg-stone-500", chip: "bg-stone-200 text-stone-900 ring-stone-400" },
};

/** When a day has several calls, the calendar shows the most important outcome. */
export const STATUS_PRIORITY: SessionStatus[] = ["stopped", "completed", "no_response", "skipped", "rescheduled"];
