"use client";

import { useAppState } from "@/lib/client/use-app-state";
import { Transcript } from "@/components/transcript";

export default function ElderHistoryPage() {
  const { data, loading } = useAppState();
  if (loading) return <p>Loading…</p>;
  const sessions = data?.sessions?.slice(0, 10) ?? [];

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-bold">पिछली कसरत</h1>
      {sessions.map((s) => (
        <article key={s.id} className="rounded-2xl border border-[#E8D8C4] bg-white p-4">
          <p className="font-semibold">
            {s.date} · {s.status} · {s.exercisesDone}/{s.exercisesTotal}
          </p>
          <Transcript lines={s.transcript.slice(-6)} className="mt-2 max-h-48 overflow-y-auto text-sm" />
        </article>
      ))}
    </div>
  );
}