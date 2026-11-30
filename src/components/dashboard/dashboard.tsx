"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BellRing, CheckCircle2, Flame, Loader2, MessageCircle, RotateCcw, TrendingDown, TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Transcript } from "@/components/transcript";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { formatClock } from "@/lib/conversation/language";
import { formatDateTimeIST, formatDayLabel, formatTimeIST } from "@/lib/dates";
import { STATUS_META } from "@/lib/labels";
import { useAppState } from "@/lib/client/use-app-state";
import { PAIN_LABEL, redFlagReason } from "@/lib/summary";
import { cn } from "@/lib/utils";
import type { SessionRecord } from "@/lib/types";
import { computeStats } from "@/lib/stats";
import { useI18n } from "@/components/i18n-provider";
import { DEMO_IDS } from "@/lib/auth/constants";
import { PainChart } from "./pain-chart";
import { SessionCalendar } from "./session-calendar";

function Stat({ icon: Icon, label, hi, value, tone }: { icon: typeof Flame; label: string; hi: string; value: string; tone: string }) {
  const { pick } = useI18n();
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", tone)}>
          <Icon className="size-6" aria-hidden />
        </span>
        <div>
          <p className="text-2xl leading-none font-bold">{value}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {pick(label, hi)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionDetail({ session, elderLabel }: { session: SessionRecord; elderLabel: string }) {
  const meta = STATUS_META[session.status];
  const { locale, pick } = useI18n();
  const pain = (p: SessionRecord["painBefore"]) => (p ? (locale === "en" ? PAIN_LABEL[p].en : PAIN_LABEL[p].hi) : "—");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full px-3 py-1 text-sm font-semibold ring-1", meta.chip)}>
          {locale === "en" ? meta.en : meta.hi}
        </span>
        <span className="text-muted-foreground">
          {formatDayLabel(session.date)}, {formatTimeIST(session.startedAt)}
        </span>
        {session.routine === "gentle" && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900">{pick("Gentle routine", "हल्की कसरत")}</span>}
        {session.keypadUsed && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-900">{pick("Keypad used", "कीपैड से जवाब")}</span>}
        {session.source === "seed" && <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{pick("Demo data", "डेमो डेटा")}</span>}
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-muted p-2">
          <dt className="text-xs text-muted-foreground">{pick("Exercises", "कसरत")}</dt>
          <dd className="text-lg font-bold">
            {session.exercisesDone}/{session.exercisesTotal}
          </dd>
        </div>
        <div className="rounded-xl bg-muted p-2">
          <dt className="text-xs text-muted-foreground">{pick("Pain before", "पहले दर्द")}</dt>
          <dd className="text-lg font-bold">{pain(session.painBefore)}</dd>
        </div>
        <div className="rounded-xl bg-muted p-2">
          <dt className="text-xs text-muted-foreground">{pick("Pain after", "बाद में दर्द")}</dt>
          <dd className="text-lg font-bold">{pain(session.painAfter)}</dd>
        </div>
      </dl>
      {session.redFlag && (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-900 ring-1 ring-red-200">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          {pick("Stopped for", "रोका गया:")} {redFlagReason(session.redFlag)}: &ldquo;{session.redFlag.quote}&rdquo;
        </p>
      )}
      {session.concerns.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {session.concerns.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
      <div className="max-h-[460px] overflow-y-auto rounded-xl bg-background p-3 ring-1 ring-border">
        <Transcript lines={session.transcript} elderLabel={elderLabel} autoScroll={false} />
      </div>
    </div>
  );
}

export function Dashboard() {
  const { data, loading, error, refresh } = useAppState({ pollMs: 5000 });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const { locale, pick } = useI18n();

  const stats = useMemo(() => (data ? computeStats(data.sessions, data.alerts) : null), [data]);

  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label={pick("Loading", "लोड हो रहा है")} />
      </div>
    );
  }
  if (error || !data || !stats) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{pick("Could not load the dashboard", "डैशबोर्ड नहीं खुला")}</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="h-11 px-4 text-base" onClick={() => refresh()}>
            {pick("Try again", "फिर कोशिश करें")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { elder, sessions, alerts } = data;
  const dayList = selectedDate ? sessions.filter((s) => s.date === selectedDate) : [];
  const selected =
    sessions.find((s) => s.id === selectedId) ?? (dayList.length ? dayList[0] : undefined) ?? sessions[0];
  const isLatest = selected?.id === sessions[0]?.id;

  const acknowledge = async (id: string) => {
    await fetch(`/api/alerts/${id}`, { method: "PATCH" });
    refresh();
  };

  const reset = async () => {
    setResetting(true);
    try {
      await fetch("/api/reset", { method: "POST" });
      setSelectedDate(null);
      setSelectedId(null);
      await refresh();
      setResetOpen(false);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {pick(`${elder.salutation}'s progress`, `${elder.salutation} की प्रगति`)}
          </h1>
          <p className="text-muted-foreground">
            {elder.name} · {locale === "en" ? CONDITION_LABELS[elder.condition].en : CONDITION_LABELS[elder.condition].hi} · {elder.city || "—"} ·{" "}
            {pick(`daily call at ${formatClock(elder.callTime)}`, `रोज़ ${formatClock(elder.callTime)} पर कॉल`)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* The call itself runs on the elder's phone (role-protected), so family gets the WhatsApp thread here. */}
          <Link href="/family/whatsapp" className={cn(buttonVariants(), "h-12 px-4 text-base")}>
            <MessageCircle aria-hidden /> {pick("WhatsApp updates", "WhatsApp अपडेट")}
          </Link>
          {/* Reset only restores Taya ji's demo data, so it is only offered on the demo profile. */}
          {elder.id === DEMO_IDS.elder && (
            <Dialog open={resetOpen} onOpenChange={setResetOpen}>
              <DialogTrigger render={<Button variant="outline" className="h-12 px-4 text-base" />}>
                <RotateCcw aria-hidden /> {pick("Reset demo", "डेमो रीसेट")}
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="text-lg">{pick("Reset demo data?", "डेमो डेटा रीसेट करें?")}</DialogTitle>
                  <DialogDescription className="text-base">
                    {pick(
                      "This restores Taya ji's profile and two weeks of demo sessions, messages and alerts. Accounts you created stay.",
                      "इससे ताया जी की प्रोफ़ाइल और दो हफ़्ते की डेमो कॉल, संदेश और अलर्ट वापस आ जाते हैं। आपके बनाए खाते बने रहते हैं।",
                    )}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose render={<Button variant="outline" className="h-11 px-4" />}>{pick("Cancel", "रद्द करें")}</DialogClose>
                  <Button className="h-11 px-4" onClick={reset} disabled={resetting}>
                    {resetting && <Loader2 className="animate-spin" aria-hidden />} {pick("Reset", "रीसेट")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={CheckCircle2} label="Done this week" hi="इस हफ़्ते" value={`${stats.weekDone}/7`} tone="bg-emerald-100 text-emerald-800" />
        <Stat icon={Flame} label="Day streak" hi="लगातार दिन" value={String(stats.streak)} tone="bg-orange-100 text-orange-800" />
        <Stat
          icon={TrendingDown}
          label="Avg pain drop"
          hi="दर्द में कमी"
          value={stats.avgDrop === null ? "—" : `${stats.avgDrop >= 0 ? "−" : "+"}${Math.abs(stats.avgDrop).toFixed(1)}`}
          tone="bg-teal-100 text-teal-800"
        />
        <Stat
          icon={BellRing}
          label="Open alerts"
          hi="ज़रूरी सूचना"
          value={String(stats.openAlerts)}
          tone={stats.openAlerts ? "bg-red-100 text-red-800" : "bg-stone-100 text-stone-700"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">{pick("Calendar", "कैलेंडर")}</CardTitle>
              <CardDescription>{pick("Tap a day to read that call.", "किसी दिन पर टैप करके उस दिन की कॉल पढ़ें।")}</CardDescription>
            </CardHeader>
            <CardContent>
              <SessionCalendar
                sessions={sessions}
                selectedDate={selectedDate ?? selected?.date ?? null}
                onSelect={(d) => {
                  setSelectedDate(d);
                  setSelectedId(null);
                }}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">{pick("Pain trend", "दर्द का रुझान")}</CardTitle>
              <CardDescription>{pick("Self-reported, before vs after each session (last 14).", "खुद बताया गया, हर कॉल से पहले और बाद (पिछली 14)।")}</CardDescription>
            </CardHeader>
            <CardContent>
              <PainChart sessions={sessions} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">{pick("Alerts", "सूचनाएँ")}</CardTitle>
              <CardDescription>
                {pick("Safety stops and concerns. Urgent ones are also sent on WhatsApp immediately.", "सुरक्षा रोक और चिंताएँ। ज़रूरी सूचना तुरंत WhatsApp पर भी जाती है।")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <p className="py-6 text-center text-muted-foreground">{pick("No alerts. All good.", "कोई सूचना नहीं। सब ठीक है।")}</p>
              ) : (
                <ul className="space-y-3">
                  {alerts.map((a) => (
                    <li
                      key={a.id}
                      className={cn(
                        "rounded-xl p-3 ring-1",
                        a.severity === "urgent" ? "bg-red-50 ring-red-200" : "bg-amber-50 ring-amber-200",
                        a.acknowledged && "opacity-70",
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className={cn("font-semibold", a.severity === "urgent" ? "text-red-800" : "text-amber-900")}>
                            {a.severity === "urgent" ? pick("Urgent", "ज़रूरी") : pick("Note", "ध्यान दें")}: {a.reason}
                          </p>
                          {a.quote && <p className="text-sm">&ldquo;{a.quote}&rdquo;</p>}
                          <p className="text-xs text-muted-foreground">{formatDateTimeIST(a.createdAt)}</p>
                        </div>
                        {a.acknowledged ? (
                          <span className="text-sm text-muted-foreground">{pick("Checked", "देख लिया")}</span>
                        ) : (
                          <Button variant="outline" className="h-10 px-3 text-sm" onClick={() => acknowledge(a.id)}>
                            {pick("I've called them", "बात कर ली")}
                          </Button>
                        )}
                      </div>
                      {a.sessionId && (
                        <button
                          type="button"
                          className="mt-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                          onClick={() => {
                            setSelectedId(a.sessionId);
                            setSelectedDate(null);
                          }}
                        >
                          {pick("View call transcript", "कॉल की बातचीत देखें")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="lg:sticky lg:top-24 lg:self-start">
          <CardHeader>
            <CardTitle className="text-xl">{isLatest ? pick("Last call transcript", "पिछली कॉल की बातचीत") : pick("Call transcript", "कॉल की बातचीत")}</CardTitle>
            {dayList.length > 1 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {dayList.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-sm ring-1",
                      selected?.id === s.id ? "bg-primary text-primary-foreground ring-primary" : "ring-border hover:bg-muted",
                    )}
                  >
                    {formatTimeIST(s.startedAt)} · {locale === "en" ? STATUS_META[s.status].en : STATUS_META[s.status].hi}
                  </button>
                ))}
              </div>
            )}
          </CardHeader>
          <CardContent>
            {selected ? (
              <SessionDetail session={selected} elderLabel={elder.salutation} />
            ) : (
              <p className="py-10 text-center text-muted-foreground">
                {pick("No calls yet. The first morning call will show here.", "अभी कोई कॉल नहीं। पहली सुबह की कॉल यहाँ दिखेगी।")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
