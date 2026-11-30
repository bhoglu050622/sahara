"use client";

import { useState } from "react";
import { useAppState } from "@/lib/client/use-app-state";

export function ScheduleEditor() {
  const { data, refresh } = useAppState();
  const [time, setTime] = useState(data?.elder?.callTime ?? "07:30");
  const [saved, setSaved] = useState(false);

  if (!data?.elder) return null;

  const save = async () => {
    const res = await fetch("/api/elder", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data.elder, callTime: time }),
    });
    if (res.ok) {
      setSaved(true);
      await refresh();
    }
  };

  return (
    <div className="max-w-md space-y-4 rounded-2xl border border-[#E8D8C4] bg-white p-6">
      <p className="text-sm text-[#6B5C4E]">Daily voice call for {data.elder.salutation}</p>
      <input type="time" className="w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-xl" value={time} onChange={(e) => setTime(e.target.value)} />
      <button type="button" onClick={() => void save()} className="w-full rounded-xl bg-[#0D7C66] py-3 font-semibold text-white">
        Save time
      </button>
      {saved && <p className="text-sm text-[#0D7C66]">Saved (sandbox).</p>}
    </div>
  );
}