"use client";

import Link from "next/link";
import { BellRing, Loader2, MessageCircle, Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_SCENARIOS } from "@/lib/conversation/demo-scenarios";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { formatClock, LANGUAGE_LABELS } from "@/lib/conversation/language";
import { formatDayLabel, formatTimeIST } from "@/lib/dates";
import { STATUS_META } from "@/lib/labels";
import { useAppState } from "@/lib/client/use-app-state";
import { PAIN_LABEL } from "@/lib/summary";
import { cn } from "@/lib/utils";

export function HomeOverview() {
  const { data, loading, error, refresh } = useAppState();

  if (loading) {
    return (
      <Card className="grid min-h-64 place-items-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading" />
      </Card>
    );
  }
  if (error || !data) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          <p className="font-semibold">Could not reach the Sahara server.</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <button className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")} onClick={() => refresh()}>
            Try again
          </button>
        </CardContent>
      </Card>
    );
  }

  const { elder, sessions, alerts, messages } = data;
  const last = sessions[0];
  const openAlerts = alerts.filter((a) => !a.acknowledged);
  const lastMessage = messages.find((m) => m.kind === "summary");

  return (
    <Card className="border-0 shadow-xl ring-1 ring-border">
      <CardHeader>
        <p className="text-sm font-medium text-muted-foreground">Today · आज</p>
        <CardTitle className="text-2xl">
          {elder.salutation} <span className="font-normal text-muted-foreground">({elder.name})</span>
        </CardTitle>
        <p className="text-base text-muted-foreground">
          {CONDITION_LABELS[elder.condition].en} · {CONDITION_LABELS[elder.condition].hi} · {LANGUAGE_LABELS[elder.language].en}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-r from-amber-100 to-orange-100 p-4 ring-1 ring-amber-300">
          <p className="text-sm font-semibold text-amber-950">Try the judge demo, no keys needed · जज डेमो</p>
          <p className="mt-0.5 text-sm text-amber-900/80">One-click autoplay calls. Pause or take over anytime.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_SCENARIOS.map((s) => (
              <Link
                key={s.id}
                href={`/call?demo=${s.id}`}
                className="rounded-xl bg-white/80 px-3 py-2 text-sm leading-tight font-semibold text-amber-950 ring-1 ring-amber-200 transition hover:bg-white"
              >
                {s.title}
                <span className="block text-xs font-normal text-amber-900/80">{s.titleHi}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-4 text-secondary-foreground">
          <div>
            <p className="text-sm">Daily call · रोज़ की कॉल</p>
            <p className="text-3xl font-bold">{formatClock(elder.callTime)}</p>
          </div>
          <Link href="/call?start=1" className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full bg-card px-5 text-base")}>
            <Phone aria-hidden /> Start call now
          </Link>
        </div>
        {last && (
          <div className="rounded-2xl bg-muted p-4">
            <p className="text-sm text-muted-foreground">
              Last call · पिछली कॉल — {formatDayLabel(last.date)}, {formatTimeIST(last.startedAt)}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-lg font-semibold">
              <span className={cn("rounded-full px-2.5 py-0.5 text-sm ring-1", STATUS_META[last.status].chip)}>{STATUS_META[last.status].en}</span>
              {last.exercisesDone}/{last.exercisesTotal} exercises
              {last.painBefore && last.painAfter && (
                <span className="text-base font-normal text-muted-foreground">
                  · pain {PAIN_LABEL[last.painBefore].roman} → {PAIN_LABEL[last.painAfter].roman}
                </span>
              )}
            </p>
          </div>
        )}
        {openAlerts.length > 0 && (
          <Link href="/dashboard" className="flex items-center gap-2 rounded-2xl bg-red-50 p-4 font-semibold text-red-800 ring-1 ring-red-200 hover:bg-red-100">
            <BellRing className="size-5" aria-hidden /> {openAlerts.length} {openAlerts.length > 1 ? "alerts need" : "alert needs"} your attention
          </Link>
        )}
        {lastMessage && (
          <Link href="/whatsapp" className="block rounded-2xl bg-whatsapp-bg p-4 hover:brightness-[0.98]">
            <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-whatsapp-dark">
              <MessageCircle className="size-4" aria-hidden /> Latest WhatsApp to {elder.familyName}
            </p>
            <p className="line-clamp-3 whitespace-pre-line text-stone-800">{lastMessage.body}</p>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
