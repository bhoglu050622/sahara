import type { SessionStatus } from "@/lib/types";

export const STATUS_META: Record<SessionStatus, { hi: string; en: string; dot: string; chip: string }> = {
  completed: { hi: "पूरा", en: "Completed", dot: "bg-[#0D7C66]", chip: "bg-[#E6F2EF] text-[#0B5F4F] ring-[#0D7C66]/20" },
  stopped: { hi: "रोका गया", en: "Stopped", dot: "bg-[#B42318]", chip: "bg-[#FEF3F2] text-[#B42318] ring-[#B42318]/20" },
  skipped: { hi: "छोड़ा", en: "Skipped", dot: "bg-[#C08A2E]", chip: "bg-[#F7EEDD] text-[#7A5418] ring-[#C08A2E]/25" },
  rescheduled: { hi: "बाद में", en: "Rescheduled", dot: "bg-[#6B7FA3]", chip: "bg-[#EBEFF5] text-[#3F5274] ring-[#6B7FA3]/25" },
  no_response: { hi: "जवाब नहीं", en: "No response", dot: "bg-[#A89888]", chip: "bg-[#F0EBE4] text-[#5C4A3A] ring-[#A89888]/30" },
  incomplete: { hi: "अधूरा", en: "Incomplete", dot: "bg-[#C08A2E]", chip: "bg-[#F7EEDD] text-[#7A5418] ring-[#C08A2E]/25" },
};

/** When a day has several calls, the calendar shows the most important outcome. */
export const STATUS_PRIORITY: SessionStatus[] = ["stopped", "incomplete", "completed", "no_response", "skipped", "rescheduled"];
