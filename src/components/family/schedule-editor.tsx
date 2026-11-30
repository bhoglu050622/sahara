"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useAppState } from "@/lib/client/use-app-state";
import { formatClock } from "@/lib/conversation/language";
import { useI18n } from "@/components/i18n-provider";
import type { Elder } from "@/lib/types";

export function ScheduleEditor() {
  const { data, loading, refresh } = useAppState();
  const { pick } = useI18n();

  if (loading) {
    return <Loader2 className="size-8 animate-spin text-[#6B5C4E]" aria-label={pick("Loading", "लोड हो रहा है")} />;
  }
  if (!data?.elder) return <p className="text-[#B42318]">{pick("No linked elder yet.", "अभी कोई बुज़ुर्ग जुड़े नहीं हैं।")}</p>;
  // Keyed by the saved time so the input starts from the real value once data has loaded.
  return <ScheduleForm key={data.elder.callTime} elder={data.elder} onSaved={refresh} />;
}

function ScheduleForm({ elder, onSaved }: { elder: Elder; onSaved: () => Promise<void> }) {
  const { pick } = useI18n();
  const [time, setTime] = useState(elder.callTime);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const save = async () => {
    setStatus("saving");
    const res = await fetch("/api/elder", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...elder, callTime: time }),
    });
    setStatus(res.ok ? "saved" : "error");
    if (res.ok) await onSaved();
  };

  return (
    <div className="max-w-md space-y-4 rounded-2xl border border-[#E8D8C4] bg-white p-6">
      <p className="text-sm text-[#6B5C4E]">
        {pick(`Sahara calls ${elder.salutation} every day at this time.`, `सहारा रोज़ इसी समय ${elder.salutation} को कॉल करती है।`)}
      </p>
      <input
        type="time"
        className="w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-xl"
        value={time}
        aria-label={pick("Daily call time", "रोज़ कॉल का समय")}
        onChange={(e) => {
          setTime(e.target.value);
          setStatus("idle");
        }}
      />
      <button
        type="button"
        disabled={status === "saving" || !time || time === elder.callTime}
        onClick={() => void save()}
        className="w-full rounded-xl bg-[#0D7C66] py-3 font-medium text-white transition-colors hover:bg-[#0a6b58] disabled:opacity-50"
      >
        {pick("Save time", "समय सेव करें")}
      </button>
      {status === "saved" && (
        <p className="text-sm text-[#0D7C66]">
          {pick(`Saved. Next call at ${formatClock(elder.callTime)}.`, `सेव हो गया। अगली कॉल ${formatClock(elder.callTime)} पर।`)}
        </p>
      )}
      {status === "error" && <p className="text-sm text-[#B42318]">{pick("Could not save. Try again.", "सेव नहीं हुआ। फिर कोशिश करें।")}</p>}
    </div>
  );
}
