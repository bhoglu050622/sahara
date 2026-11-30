"use client";

import Link from "next/link";
import { Loader2, Mic, Phone } from "lucide-react";
import { useAppState } from "@/lib/client/use-app-state";
import { streakDays, todaySession } from "@/lib/elder-home";
import { formatPhone } from "@/lib/validation";

export function ElderHome() {
  const { data, loading, error } = useAppState();

  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-[#6B5C4E]">
        <Loader2 className="size-8 animate-spin" />
      </div>
    );
  }
  if (error || !data?.elder) {
    return <p className="text-[#B42318]">Could not load profile.</p>;
  }

  const streak = streakDays(data.sessions);
  const today = todaySession(data.sessions);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[#6B5C4E]">नमस्ते</p>
        <h1 className="font-[family-name:var(--font-mukta)] text-3xl font-bold">{data.elder.salutation}</h1>
        <p className="text-[#6B5C4E]">{data.elder.city}</p>
      </div>

      <div className="rounded-2xl border-2 border-[#0D7C66] bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-[#0D7C66]">आज की कसरत · Voice first</p>
        {today ? (
          <p className="mt-2 text-lg">
            Session {today.status} · {today.exercisesDone}/{today.exercisesTotal} exercises
          </p>
        ) : (
          <p className="mt-2 text-lg font-[family-name:var(--font-mukta)]">अभी शुरू करें — आवाज़ में जवाब दें</p>
        )}
        <p className="mt-1 flex items-center gap-2 text-sm text-[#6B5C4E]">
          <Mic className="size-4" aria-hidden /> Chrome में हिंदी बोलकर जवाब · buttons backup
        </p>
        <Link
          href="/elder/session?start=1"
          className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#0D7C66] text-lg font-semibold text-white hover:bg-[#0a6b58]"
        >
          <Phone className="size-5" aria-hidden />
          Start today&apos;s exercise
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#E8D8C4] bg-white p-4">
          <p className="text-sm text-[#6B5C4E]">Streak</p>
          <p className="text-3xl font-bold text-[#C45C26]">{streak}</p>
          <p className="text-xs text-[#8A7968]">days completed</p>
        </div>
        <div className="rounded-2xl border border-[#E8D8C4] bg-white p-4">
          <p className="text-sm text-[#6B5C4E]">Daily call</p>
          <p className="text-3xl font-bold">{data.elder.callTime}</p>
          <p className="text-xs text-[#8A7968]">{formatPhone(data.elder.phone)}</p>
        </div>
      </div>

      <Link
        href="/elder/sos"
        className="flex min-h-12 items-center justify-center rounded-2xl border-2 border-[#B42318] bg-[#FEF3F2] text-base font-semibold text-[#B42318]"
      >
        SOS / help · मदद
      </Link>
    </div>
  );
}