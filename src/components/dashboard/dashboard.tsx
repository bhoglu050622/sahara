"use client";
import { isLatinMarketingUi } from "@/lib/i18n";

import { Suspense, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTimeline } from "@/components/dashboard/alert-timeline";
import { FiguresRow } from "@/components/dashboard/figures-row";
import { Transcript } from "@/components/transcript";
import { displaySalutation } from "@/lib/i18n/persona-display";
import { formatDateTimeIST, formatDayLabel, formatTimeIST } from "@/lib/dates";
import { STATUS_META } from "@/lib/labels";
import { useAppState } from "@/lib/client/use-app-state";
import { buildAlertListTitle } from "@/lib/alert-display";
import { PAIN_LABEL, redFlagLabelFor } from "@/lib/summary";
import { cn } from "@/lib/utils";
import type { SessionRecord } from "@/lib/types";
import { displayElderQuote } from "@/lib/elder-spoken";
import { computeStats } from "@/lib/stats";
import { useI18n } from "@/components/i18n-provider";
import { PainChart } from "./pain-chart";
import { SessionCalendar } from "./session-calendar";
import { FamilyOverviewHero } from "./family-overview-hero";
import { WhatsAppPreviewCard } from "./whatsapp-preview-card";
import { FamilyQuickActions } from "./family-quick-actions";
import { AskPapaCard } from "./ask-papa-card";
import { DataScreenShell, DataScreenSkeleton } from "@/components/data-screen-shell";
import { resolveDataScreenPhase } from "@/lib/data-screen-state";
import { useForcedDataState } from "@/lib/client/use-forced-data-state";

function SessionDetail({
  session,
  elderLabel,
  callLocale,
}: {
  session: SessionRecord;
  elderLabel: string;
  callLocale: string;
}) {
  const meta = STATUS_META[session.status];
  const { locale, pick } = useI18n();
  const pain = (p: SessionRecord["painBefore"]) => (p ? (isLatinMarketingUi(locale) ? PAIN_LABEL[p].en : PAIN_LABEL[p].hi) : "—");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-md px-2 py-0.5 text-sm font-medium ring-1", meta.chip)}>
          {isLatinMarketingUi(locale) ? meta.en : meta.hi}
        </span>
        <span className="text-muted-foreground">
          {formatDayLabel(session.date, locale)}, {formatTimeIST(session.startedAt, locale)}
        </span>
        {session.routine === "gentle" && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900">{pick("Gentle routine", "हल्की कसरत")}</span>}
        {session.keypadUsed && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-900">{pick("Keypad used", "कीपैड से जवाब")}</span>}
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-muted p-2">
          <dt className="text-xs text-muted-foreground">{pick("Exercises", "कसरत")}</dt>
          <dd className="text-lg font-semibold">
            {session.exercisesDone}/{session.exercisesTotal}
          </dd>
        </div>
        <div className="rounded-xl bg-muted p-2">
          <dt className="text-xs text-muted-foreground">{pick("Pain before", "पहले दर्द")}</dt>
          <dd className="text-lg font-semibold">{pain(session.painBefore)}</dd>
        </div>
        <div className="rounded-xl bg-muted p-2">
          <dt className="text-xs text-muted-foreground">{pick("Pain after", "बाद में दर्द")}</dt>
          <dd className="text-lg font-semibold">{pain(session.painAfter)}</dd>
        </div>
      </dl>
      {session.redFlag && (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-900 ring-1 ring-red-200">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          {pick("Stopped for", "रोका गया:")} {redFlagLabelFor(session.redFlag.category, locale)}: &ldquo;
          {displayElderQuote(locale, callLocale, session.redFlag.quote)}&rdquo;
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
        <Transcript
          lines={session.transcript}
          elderLabel={elderLabel}
          callLocale={callLocale}
          latinToggle
          autoScroll={false}
        />
      </div>
    </div>
  );
}

export function Dashboard() {
  return (
    <Suspense fallback={<DataScreenSkeleton variant="dashboard" />}>
      <DashboardBody />
    </Suspense>
  );
}

function DashboardBody() {
  const forced = useForcedDataState();
  const { data, loading, error, refresh } = useAppState({ pollMs: 5000 });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { locale, pick } = useI18n();

  const stats = useMemo(() => (data ? computeStats(data.sessions, data.alerts) : null), [data]);

  const phase = resolveDataScreenPhase(forced, {
    loading,
    error: error ?? (!loading && !data ? "missing" : null),
    isEmpty: Boolean(data && data.sessions.length === 0 && data.alerts.length === 0),
  });

  if (phase !== "ready" || !data || !stats) {
    return (
      <DataScreenShell
        phase={phase === "ready" ? "loading" : phase}
        variant="dashboard"
        onRetry={() => void refresh()}
        emptyAction={
          <Link href="/family/schedule" className={cn(buttonVariants(), "min-h-11 px-4 text-base")}>
            {pick("Set call time", "कॉल का समय")}
          </Link>
        }
      >
        {null}
      </DataScreenShell>
    );
  }

  const { elder, sessions, alerts, consent } = data;
  const dayList = selectedDate ? sessions.filter((s) => s.date === selectedDate) : [];
  const selected =
    sessions.find((s) => s.id === selectedId) ?? (dayList.length ? dayList[0] : undefined) ?? sessions[0];
  const isLatest = selected?.id === sessions[0]?.id;

  const acknowledge = async (id: string) => {
    const ackRes = await fetch(`/api/alerts/${id}/ack`, { method: "POST" });
    if (!ackRes.ok) await fetch(`/api/alerts/${id}`, { method: "PATCH" });
    refresh();
  };

  return (
    <DataScreenShell phase="ready" variant="dashboard" onRetry={() => void refresh()}>
    <MotionConfig reducedMotion="user">
    <div className="space-y-6">
      <FamilyOverviewHero
        elder={elder}
        weekDone={stats.weekDone}
        safeStreak={stats.safeStreak}
        latestSession={sessions[0]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <WhatsAppPreviewCard messages={data.messages} />
        <FamilyQuickActions />
        <AskPapaCard elderId={elder.id} salutation={elder.salutation} />
      </div>

      <FiguresRow
        weekDone={stats.weekDone}
        safeStreak={stats.safeStreak}
        lastPain={stats.lastPain}
        consent={consent ?? null}
      />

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
                            {buildAlertListTitle(a, locale, a.severity === "urgent" ? "urgent" : "note", {
                              urgent: pick("Urgent", "ज़रूरी"),
                              note: pick("Note", "ध्यान दें"),
                            })}
                          </p>
                          {a.severity !== "urgent" && a.quote && <p className="text-sm">&ldquo;{a.quote}&rdquo;</p>}
                          {a.severity !== "urgent" ? (
                            <p className="text-xs text-muted-foreground">{formatDateTimeIST(a.createdAt, locale)}</p>
                          ) : null}
                        </div>
                        {a.acknowledged ? (
                          <span className="text-sm text-muted-foreground">{pick("Checked", "देख लिया")}</span>
                        ) : (
                          <Button variant="outline" className="h-10 px-3 text-sm" onClick={() => acknowledge(a.id)}>
                            {pick("I've called them", "बात कर ली")}
                          </Button>
                        )}
                      </div>
                      {a.severity === "urgent" && (
                        <AlertTimeline alert={a} callLocale={elder.callLocale ?? "hi"} />
                      )}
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
                    {formatTimeIST(s.startedAt, locale)} · {isLatinMarketingUi(locale) ? STATUS_META[s.status].en : STATUS_META[s.status].hi}
                  </button>
                ))}
              </div>
            )}
          </CardHeader>
          <CardContent>
            {selected ? (
              <SessionDetail
                session={selected}
                elderLabel={displaySalutation(locale, elder.salutation)}
                callLocale={elder.callLocale ?? "hi"}
              />
            ) : (
              <p className="py-10 text-center text-muted-foreground">
                {pick("No calls yet. The first morning call will show here.", "अभी कोई कॉल नहीं। पहली सुबह की कॉल यहाँ दिखेगी।")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
    </MotionConfig>
    </DataScreenShell>
  );
}
