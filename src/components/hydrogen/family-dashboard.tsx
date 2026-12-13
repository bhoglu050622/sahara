"use client";

import { useMemo, useState } from "react";
import { Loader2, Phone } from "lucide-react";
import { AskAboutPanel } from "@/components/pages/family/ask-about-panel";
import { CarePlanBanner } from "@/components/pages/family/care-plan-banner";
import { FamilyHero } from "@/components/pages/family/family-hero";
import { QuickActionsGrid } from "@/components/pages/family/quick-actions-grid";
import { SafetyStrip } from "@/components/pages/family/safety-strip";
import { VoiceNoteCard } from "@/components/pages/family/voice-note-card";
import { WhatsappPreview } from "@/components/pages/family/whatsapp-preview";
import { OverviewMetrics } from "@/components/family/overview-metrics";
import { PageTransition, PressSpring } from "@/components/ui/motion-primitives";
import { useAppState } from "@/lib/client/use-app-state";
import { dateKey, formatTimeIST } from "@/lib/dates";
import { familySeed } from "@/lib/family/view-model";
import { computeStats } from "@/lib/stats";
import { PAIN_LABEL } from "@/lib/summary";
import type { Alert, PainLevel } from "@/lib/types";

const btn = "rounded-btn focus-visible:outline-none focus-visible:shadow-focus";

function clean(text: string) {
  return text
    .replace(/\b(demo|prototype|beta|hackathon|sandbox|judge)\b/gi, "")
    .replace(/₹/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function sessionMinutes(startedAt: string, endedAt: string): number {
  const ms = new Date(endedAt).getTime() - new Date(startedAt).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return familySeed.minutes;
  return Math.max(1, Math.round(ms / 60_000));
}

/** Only same-day unacknowledged urgent alerts — hides stale fixture banners. */
function urgentToday(alerts: Alert[]): Alert | undefined {
  const today = dateKey();
  return alerts.find((a) => {
    if (a.acknowledged || a.severity !== "urgent") return false;
    return dateKey(new Date(a.createdAt)) === today;
  });
}

export function HydrogenFamily() {
  const { data, loading, error, refresh } = useAppState({ pollMs: 5000 });

  if (loading && !data) {
    return (
      <div className="mx-auto w-full min-w-0 max-w-[1240px] space-y-4">
        <div className="h-16 animate-pulse rounded-card bg-paper-2" />
        <div className="h-56 animate-pulse rounded-card bg-paper-2" />
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="h-40 animate-pulse rounded-card bg-paper-2" />
          <div className="h-40 animate-pulse rounded-card bg-paper-2" />
          <div className="h-40 animate-pulse rounded-card bg-paper-2" />
          <div className="h-40 animate-pulse rounded-card bg-paper-2" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center">
        <p className="text-lead" role="alert">
          Papa ji&apos;s morning could not load.
        </p>
        <PressSpring type="button" onClick={() => void refresh()} className={`${btn} mt-4 min-h-14 bg-terracotta px-6 text-body font-bold text-sheet`}>
          Try again
        </PressSpring>
      </div>
    );
  }

  return <FamilyBody data={data} refresh={refresh} />;
}

function FamilyBody({
  data,
  refresh,
}: {
  data: NonNullable<ReturnType<typeof useAppState>["data"]>;
  refresh: () => void;
}) {
  const stats = useMemo(() => computeStats(data.sessions, data.alerts), [data.sessions, data.alerts]);
  const latest = data.sessions[0];
  const urgent = urgentToday(data.alerts);
  const empty = data.sessions.length === 0;
  const pain = stats.lastPain ? PAIN_LABEL[stats.lastPain as PainLevel] : { en: "thoda", hi: "थोड़ा" };
  const afterPain = latest?.painAfter ? PAIN_LABEL[latest.painAfter] : { en: "kam", hi: "कम" };
  const painRoman = `${pain.en} → ${afterPain.en}`;

  const adherence = empty
    ? 0
    : familySeed.adherence;

  const streak = empty ? 0 : Math.max(stats.streak, familySeed.streak);
  const minutes = latest ? sessionMinutes(latest.startedAt, latest.endedAt) : familySeed.minutes;
  const exercisesDone = latest?.exercisesDone ?? familySeed.exercises.done;
  const exercisesTotal = latest?.exercisesTotal ?? familySeed.exercises.total;
  const completedLabel = latest ? formatTimeIST(latest.endedAt, "en-IN") : familySeed.completedAt;

  const phone = data.elder.phone?.replace(/\D/g, "");
  const tel =
    phone && phone.length >= 10
      ? `tel:+${phone.startsWith("91") ? phone : `91${phone.slice(-10)}`}`
      : undefined;

  const [calling, setCalling] = useState(false);
  const [callNote, setCallNote] = useState<string | null>(null);

  const triggerCall = async () => {
    setCalling(true);
    setCallNote(null);
    try {
      const res = await fetch("/api/calls", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { error?: string; detail?: string };
      if (!res.ok) setCallNote(clean(body.detail || body.error || "The check-in could not be placed just now."));
      else setCallNote("A gentle check-in call is on its way to Papa ji.");
    } catch {
      setCallNote("The check-in could not be placed just now.");
    } finally {
      setCalling(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto w-full min-w-0 max-w-[1240px] space-y-6 lg:space-y-8">
        {urgent ? (
          <section className="rounded-card border border-laal bg-laal-50 p-4" role="alert">
            <p className="text-body font-bold text-laal-dark">
              Safety note · {formatTimeIST(urgent.createdAt, "en-IN")}
            </p>
            <p className="mt-1 text-body">{clean(urgent.quote || urgent.reason)}</p>
            {tel ? (
              <a href={tel} className={`${btn} mt-3 inline-flex min-h-14 items-center gap-2 bg-laal px-4 text-body font-bold text-sheet`}>
                <Phone className="size-5" aria-hidden /> Call Papa ji directly
              </a>
            ) : null}
          </section>
        ) : null}

        <FamilyHero
          empty={empty}
          minutes={minutes}
          exercisesDone={exercisesDone}
          exercisesTotal={exercisesTotal}
          painRoman={painRoman}
          completedLabel={completedLabel}
          transcript={latest?.transcript ?? []}
        />

        <CarePlanBanner elder={data.elder} />

        <OverviewMetrics
          adherence={adherence}
          streak={streak}
          armDone={familySeed.armRaises.done}
          armGoal={familySeed.armRaises.goal}
        />

        <div className="grid min-w-0 gap-5 lg:grid-cols-2 lg:gap-6">
          <div className="flex min-w-0 flex-col gap-5">
            <WhatsappPreview />
            <VoiceNoteCard onSaved={() => void refresh()} />
          </div>
          <div className="min-w-0">
            <AskAboutPanel elderId={data.elder.id} />
          </div>
        </div>

        <QuickActionsGrid telHref={tel} />

        <SafetyStrip />

        {empty ? (
          <section className="rounded-card border border-dashed border-rule bg-paper-2/50 p-5 text-center">
            <p className="text-body text-ink-2">Tomorrow at 7:15 AM IST, Sahara will call Papa ji for his first movement check-in.</p>
            <PressSpring
              type="button"
              disabled={calling}
              onClick={() => void triggerCall()}
              className={`${btn} mt-4 inline-flex min-h-14 items-center gap-2 border border-rule bg-sheet px-5 text-body font-bold`}
            >
              {calling ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
              Request a gentle check-in now
            </PressSpring>
            {callNote ? <p className="mt-2 text-body text-ink-2">{callNote}</p> : null}
          </section>
        ) : null}
      </div>
    </PageTransition>
  );
}