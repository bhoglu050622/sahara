"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  FileText,
  Languages,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import { LANGUAGES } from "@/v4/live/languages";
import {
  DEFAULT_WHATSAPP_SCHEDULE,
  formatTime12hIST,
  type CarePlanRecord,
  type CarePlanWhatsAppSchedule,
} from "@/v4/reports/types";
import type { WeeklySummaryOutput } from "@/v4/whatsapp/weekly-summary";
import { cn } from "@/lib/utils";

const CARD = "rounded-[24px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)]";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-terracotta,#D95D39)] focus-visible:ring-offset-2";

const PRIMARY_LANGS = [
  { code: "hinglish", label: "Hinglish", native: "Hinglish" },
  { code: "en-IN", label: "English", native: "English" },
  { code: "hi-IN", label: "Hindi", native: "हिन्दी" },
] as const;

const REGIONAL_LANGS = LANGUAGES.filter((l) => l.code !== "en-IN" && l.code !== "hi-IN");
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export function WhatsAppWeeklyDigest({
  onSummaryQueued,
}: {
  onSummaryQueued?: () => void;
}) {
  const [language, setLanguage] = useState<string>("hinglish");
  const [recipientTab, setRecipientTab] = useState<"rohit" | "physio">("rohit");
  const [summary, setSummary] = useState<WeeklySummaryOutput | null>(null);
  const [generating, setGenerating] = useState(false);
  const [queuing, setQueuing] = useState(false);
  const [queueFeedback, setQueueFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [schedule, setSchedule] = useState<CarePlanWhatsAppSchedule>(DEFAULT_WHATSAPP_SCHEDULE);
  const [carePlan, setCarePlan] = useState<CarePlanRecord | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleSavedNote, setScheduleSavedNote] = useState<string | null>(null);

  const fetchSummary = useCallback(async (lang: string, includePhysio: boolean) => {
    setGenerating(true);
    setError(null);
    setQueueFeedback(null);
    try {
      const res = await fetch("/api/v4/whatsapp/weekly-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang, action: "generate", includePhysio }),
      });
      const body = (await res.json().catch(() => null)) as WeeklySummaryOutput | null;
      if (!res.ok || !body) {
        setError("Could not generate the weekly summary right now.");
        return;
      }
      setSummary(body);
    } catch {
      setError("Could not reach the weekly summary service.");
    } finally {
      setGenerating(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v4/whatsapp/schedule", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          body: { whatsappSchedule?: CarePlanWhatsAppSchedule; carePlan?: CarePlanRecord | null } | null,
        ) => {
          if (cancelled) return;
          const nextSchedule = body?.whatsappSchedule ?? DEFAULT_WHATSAPP_SCHEDULE;
          setSchedule(nextSchedule);
          setCarePlan(body?.carePlan ?? null);
          const initialLang = nextSchedule.preferredLanguage || "hinglish";
          setLanguage(initialLang);
          void fetchSummary(initialLang, nextSchedule.includePhysio);
        },
      )
      .catch(() => {
        if (!cancelled) void fetchSummary("hinglish", true);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchSummary]);

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    void fetchSummary(nextLang, schedule.includePhysio);
  };

  const handleQueueSummary = async () => {
    setQueuing(true);
    setError(null);
    setQueueFeedback(null);
    try {
      const res = await fetch("/api/v4/whatsapp/weekly-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          action: "queue",
          includePhysio: schedule.includePhysio,
        }),
      });
      const body = (await res.json().catch(() => null)) as WeeklySummaryOutput | null;
      if (!res.ok || !body) {
        setError("Could not queue the weekly summary right now.");
        return;
      }
      setSummary(body);
      if (body.sent) {
        setQueueFeedback("Weekly summary sent to Rohit Prasad on WhatsApp.");
      } else {
        setQueueFeedback(
          "Preview queued safely (dry-run protection active — no unsolicited live WhatsApp message fired). Added to Rohit's family log below.",
        );
      }
      onSummaryQueued?.();
    } catch {
      setError("Could not queue the weekly summary right now.");
    } finally {
      setQueuing(false);
    }
  };

  const persistSchedule = async (next: CarePlanWhatsAppSchedule) => {
    setSchedule(next);
    setSavingSchedule(true);
    setScheduleSavedNote(null);
    try {
      const res = await fetch("/api/v4/whatsapp/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        setScheduleSavedNote("Schedule saved");
        window.setTimeout(() => setScheduleSavedNote(null), 2500);
      }
    } finally {
      setSavingSchedule(false);
    }
  };

  const enabledCallSlots = carePlan?.callSchedule.filter((s) => s.enabled) ?? [];

  return (
    <section
      aria-labelledby="ai-weekly-digest-heading"
      className={cn(CARD, "p-5 sm:p-7")}
      data-testid="ai-weekly-digest"
    >
      {/* Header row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--st-sand,#E6DDD2)] pb-5 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--st-sage,#2E7D5B)]/40 bg-[var(--st-sage-soft,#E7F4EE)] px-3 py-1 text-[12px] font-semibold text-[var(--st-sage,#2E7D5B)]">
            <Sparkles className="size-3.5" aria-hidden />
            AI Family Care Digest · 12 Languages
          </span>
          <h2
            id="ai-weekly-digest-heading"
            className="text-[24px] font-semibold leading-8 tracking-[-0.2px] sm:text-[28px] sm:leading-9"
            style={{ fontFamily: "var(--st-font-serif,'Playfair Display'),Georgia,serif" }}
          >
            WhatsApp Weekly Summary &amp; Care Cadence
          </h2>
          <p className="text-[14px] leading-6 text-[var(--st-grey,#5E5850)]">
            Synthesizes Papa ji&apos;s weekly sessions, rep completion, Stop-9 safety events, and next-week focus for{" "}
            <strong className="font-semibold text-[var(--st-ink,#1A1917)]">Rohit Prasad (Bengaluru)</strong> and{" "}
            <strong className="font-semibold text-[var(--st-ink,#1A1917)]">Dr. Neha Mehta (MPT Ortho)</strong>.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={generating}
            onClick={() => void fetchSummary(language, schedule.includePhysio)}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-4 text-[14px] font-semibold text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-stone,#F2ECE3)] disabled:opacity-50",
              FOCUS,
            )}
          >
            {generating ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />}
            {generating ? "Generating…" : "Regenerate summary"}
          </button>
          <button
            type="button"
            disabled={queuing || generating}
            onClick={() => void handleQueueSummary()}
            data-testid="queue-weekly-summary-btn"
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--st-terracotta-deep,#B34120)] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#93361A] disabled:opacity-50",
              FOCUS,
            )}
          >
            {queuing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
            {queuing ? "Queuing…" : "Preview / Queue summary"}
          </button>
        </div>
      </div>

      {/* Language selector strip */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Summary language">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--st-grey,#5E5850)]">
            <Languages className="size-4" aria-hidden />
            Language:
          </span>
          {PRIMARY_LANGS.map((l) => {
            const active = language === l.code;
            return (
              <button
                key={l.code}
                type="button"
                aria-pressed={active}
                onClick={() => handleLanguageChange(l.code)}
                className={cn(
                  "min-h-10 rounded-full px-4 text-[13px] font-semibold transition-colors",
                  active
                    ? "bg-[var(--st-terracotta-deep,#B34120)] text-white"
                    : "border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-stone,#F2ECE3)]",
                  FOCUS,
                )}
              >
                {l.native}
              </button>
            );
          })}
          <select
            aria-label="More Indian languages"
            value={REGIONAL_LANGS.some((l) => l.code === language) ? language : ""}
            onChange={(e) => {
              if (e.target.value) handleLanguageChange(e.target.value);
            }}
            className="min-h-10 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-3.5 text-[13px] font-medium text-[var(--st-ink,#1A1917)]"
          >
            <option value="">More languages (9 Indian scripts)…</option>
            {REGIONAL_LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.english} · {l.native}
              </option>
            ))}
          </select>
        </div>

        {summary ? (
          <span className="rounded-full bg-[var(--st-stone,#F2ECE3)] px-3 py-1 text-[12px] font-medium text-[var(--st-grey,#5E5850)]">
            {summary.source === "gemini" ? "Synthesized by Gemini" : "Structured Weekly Digest"} ·{" "}
            {summary.deliveryMode === "live" ? "Live WhatsApp ready" : "Dry-run preview mode"}
          </span>
        ) : null}
      </div>

      {/* Metrics summary cards */}
      {summary ? (
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-3.5">
            <span className="text-[12px] font-medium text-[var(--st-grey,#5E5850)]">Weekly sessions</span>
            <p className="mt-1 text-[22px] font-semibold text-[var(--st-ink,#1A1917)]">
              {summary.metrics.sessionsCompleted}/{summary.metrics.sessionsPlanned}
              <span className="ml-1.5 text-[13px] font-normal text-[var(--st-grey,#5E5850)]">
                ({summary.metrics.totalMinutes} min)
              </span>
            </p>
          </div>
          <div className="rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-3.5">
            <span className="text-[12px] font-medium text-[var(--st-grey,#5E5850)]">Rep completion</span>
            <p className="mt-1 text-[22px] font-semibold text-[var(--st-sage,#2E7D5B)]">
              {summary.metrics.repCompletionRate}%
            </p>
          </div>
          <div className="rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-3.5">
            <span className="text-[12px] font-medium text-[var(--st-grey,#5E5850)]">Stop-9 / Pain alerts</span>
            <p className="mt-1 text-[22px] font-semibold text-[var(--st-ink,#1A1917)]">
              {summary.metrics.stop9Count}{" "}
              <span className="text-[13px] font-normal text-[var(--st-grey,#5E5850)]">calm pause</span>
            </p>
          </div>
          <div className="rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-3.5">
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--st-grey,#5E5850)]">
              <TrendingUp className="size-3.5 text-[var(--st-sage,#2E7D5B)]" aria-hidden />
              Mobility trend
            </span>
            <p className="mt-1 line-clamp-2 text-[13px] font-semibold leading-5 text-[var(--st-ink,#1A1917)]">
              {summary.metrics.mobilityTrend}
            </p>
          </div>
        </div>
      ) : null}

      {/* Main split: Warm WhatsApp chat preview + Schedule controls */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Realistic WhatsApp chat preview */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[14px] font-semibold text-[var(--st-ink,#1A1917)]">
              WhatsApp Chat Preview
            </span>
            <div className="inline-flex rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-1">
              <button
                type="button"
                onClick={() => setRecipientTab("rohit")}
                className={cn(
                  "rounded-full px-3.5 py-1 text-[12px] font-semibold transition-colors",
                  recipientTab === "rohit"
                    ? "bg-[var(--st-sage,#2E7D5B)] text-white"
                    : "text-[var(--st-grey,#5E5850)] hover:text-[var(--st-ink,#1A1917)]",
                )}
              >
                Rohit Prasad (Son)
              </button>
              <button
                type="button"
                onClick={() => setRecipientTab("physio")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-[12px] font-semibold transition-colors",
                  recipientTab === "physio"
                    ? "bg-[var(--st-sage,#2E7D5B)] text-white"
                    : "text-[var(--st-grey,#5E5850)] hover:text-[var(--st-ink,#1A1917)]",
                )}
              >
                <Stethoscope className="size-3.5" aria-hidden />
                Dr. Neha Mehta
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-[22px] border border-[var(--st-sand,#E6DDD2)] shadow-sm">
            {/* WhatsApp header bar */}
            <div className="flex items-center justify-between gap-3 bg-[#008069] px-4 py-3 text-white">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-white/20 text-[15px] font-bold">
                  स
                </span>
                <div>
                  <p className="text-[14px] font-semibold leading-tight">
                    Sahara Companion ·{" "}
                    {recipientTab === "rohit" ? "Rohit Prasad (Bengaluru)" : "Dr. Neha Mehta (MPT Ortho)"}
                  </p>
                  <p className="text-[11px] text-white/80">
                    {recipientTab === "rohit"
                      ? "Daily post-session + Sunday 7:00 PM IST digest"
                      : "Weekly clinical mobility digest"}
                  </p>
                </div>
              </div>
              <ShieldCheck className="size-5 text-white/90" aria-hidden />
            </div>

            {/* Chat body */}
            <div className="space-y-3.5 bg-[#EFEAE2] p-4 sm:p-5">
              {/* Daily post-session update bubble */}
              {recipientTab === "rohit" && summary ? (
                <div className="max-w-[92%] rounded-[14px] rounded-tl-sm bg-white px-4 py-3 shadow-sm">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--st-sage-soft,#E7F4EE)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--st-sage,#2E7D5B)]">
                      Daily Post-Session Update
                    </span>
                    <span className="text-[11px] text-[#667781]">8:14 AM IST</span>
                  </div>
                  <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[#111B21]">
                    {summary.dailyPreviewMessage}
                  </p>
                </div>
              ) : null}

              {/* AI Weekly Summary bubble */}
              <div className="max-w-[96%] rounded-[14px] rounded-tl-sm border-l-4 border-[#008069] bg-white px-4 py-3.5 shadow-sm">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--st-terracotta-soft,#FFEDE8)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--st-terracotta-deep,#B34120)]">
                    <Sparkles className="size-3" aria-hidden />
                    AI Weekly Care Summary · {schedule.weeklySummaryDay} {formatTime12hIST(schedule.weeklySummaryTime)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#667781]">
                    7:00 PM IST
                    <CheckCheck className="size-3.5 text-[#53BDEB]" aria-hidden />
                  </span>
                </div>
                {generating && !summary ? (
                  <div className="flex items-center gap-2 py-4 text-[13px] text-[#667781]">
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Synthesizing Papa ji&apos;s weekly progress…
                  </div>
                ) : (
                  <p
                    className="whitespace-pre-line text-[13.5px] leading-relaxed text-[#111B21]"
                    data-testid="weekly-summary-preview-text"
                  >
                    {recipientTab === "rohit" ? summary?.rohitMessage : summary?.physioMessage}
                  </p>
                )}
              </div>

              {recipientTab === "rohit" ? (
                <div className="ml-auto max-w-[78%] rounded-[14px] rounded-tr-sm bg-[#D9FDD3] px-3.5 py-2.5 shadow-sm">
                  <p className="text-[13.5px] text-[#111B21]">
                    Thank you Sahara! Sharing this with Dr. Neha Mehta before Monday&apos;s visit.
                  </p>
                  <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-[#667781]">
                    <span>7:03 PM</span>
                    <CheckCheck className="size-3.5 text-[#53BDEB]" aria-hidden />
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {queueFeedback ? (
            <p
              role="status"
              data-testid="weekly-queue-feedback"
              className="flex items-start gap-2 rounded-[14px] border border-[var(--st-sage,#2E7D5B)]/40 bg-[var(--st-sage-soft,#E7F4EE)] px-4 py-3 text-[13.5px] font-medium text-[var(--st-sage,#2E7D5B)]"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{queueFeedback}</span>
            </p>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-[14px] border border-[var(--st-crimson,#C62828)]/30 bg-[var(--st-crimson-soft,#FDECEC)] px-4 py-3 text-[13.5px] font-medium text-[var(--st-crimson,#C62828)]"
            >
              {error}
            </p>
          ) : null}
        </div>

        {/* Schedule controls & active care plan calls */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="rounded-[20px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[var(--st-ink,#1A1917)]">
                <MessageCircle className="size-4 text-[var(--st-sage,#2E7D5B)]" aria-hidden />
                WhatsApp Schedule Controls
              </h3>
              {savingSchedule ? (
                <span className="text-[12px] text-[var(--st-grey,#5E5850)]">Saving…</span>
              ) : scheduleSavedNote ? (
                <span className="text-[12px] font-semibold text-[var(--st-sage,#2E7D5B)]">{scheduleSavedNote}</span>
              ) : null}
            </div>

            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] bg-white p-3.5">
                <div>
                  <span className="block text-[14px] font-semibold text-[var(--st-ink,#1A1917)]">
                    Daily post-session update
                  </span>
                  <span className="text-[12px] text-[var(--st-grey,#5E5850)]">
                    Instant WhatsApp summary after every check-in
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={schedule.postSessionUpdate}
                  onChange={(e) => void persistSchedule({ ...schedule, postSessionUpdate: e.target.checked })}
                  className="size-5 shrink-0 accent-[var(--st-sage,#2E7D5B)]"
                />
              </label>

              <div className="space-y-2.5 rounded-[14px] bg-white p-3.5">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <div>
                    <span className="block text-[14px] font-semibold text-[var(--st-ink,#1A1917)]">
                      Weekly AI Summary
                    </span>
                    <span className="text-[12px] text-[var(--st-grey,#5E5850)]">
                      Every {schedule.weeklySummaryDay} · {formatTime12hIST(schedule.weeklySummaryTime)}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={schedule.weeklySummaryEnabled}
                    onChange={(e) => void persistSchedule({ ...schedule, weeklySummaryEnabled: e.target.checked })}
                    className="size-5 shrink-0 accent-[var(--st-sage,#2E7D5B)]"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    aria-label="Weekly AI summary day"
                    value={schedule.weeklySummaryDay}
                    onChange={(e) =>
                      void persistSchedule({
                        ...schedule,
                        weeklySummaryDay: e.target.value as (typeof DAYS)[number],
                      })
                    }
                    className="min-h-9 rounded-[10px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-2.5 text-[13px] font-medium"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    aria-label="Weekly AI summary time"
                    value={schedule.weeklySummaryTime}
                    onChange={(e) => void persistSchedule({ ...schedule, weeklySummaryTime: e.target.value })}
                    className="min-h-9 rounded-[10px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-2.5 text-[13px] font-medium"
                  />
                  <span className="text-[12px] text-[var(--st-grey,#5E5850)]">IST</span>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] bg-white p-3.5">
                <div>
                  <span className="block text-[14px] font-semibold text-[var(--st-ink,#1A1917)]">
                    Copy Dr. Neha Mehta (MPT Ortho)
                  </span>
                  <span className="text-[12px] text-[var(--st-grey,#5E5850)]">
                    Send weekly clinical note alongside Rohit&apos;s digest
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={schedule.includePhysio}
                  onChange={(e) => void persistSchedule({ ...schedule, includePhysio: e.target.checked })}
                  className="size-5 shrink-0 accent-[var(--st-sage,#2E7D5B)]"
                />
              </label>
            </div>
          </div>

          {/* Active care plan call schedule card */}
          <div className="rounded-[20px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-stone,#F2ECE3)]/70 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--st-ink,#1A1917)]">
                  <CalendarClock className="size-4 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />
                  Active Care Plan Schedule
                </h3>
                <p className="mt-1 text-[13px] text-[var(--st-grey,#5E5850)]">
                  {carePlan ? `${carePlan.reportTitle} · ${carePlan.clinicianName}` : "Dr. Neha Mehta · Week 3 Knee & Mobility"}
                </p>
              </div>
              <Link
                href="/family/reports"
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--st-terracotta,#D95D39)] bg-white px-3.5 text-[12px] font-semibold text-[var(--st-terracotta-deep,#B34120)] hover:bg-[var(--st-terracotta-soft,#FFEDE8)]",
                  FOCUS,
                )}
              >
                <FileText className="size-3.5" aria-hidden />
                {carePlan ? "Update report" : "Add report"}
              </Link>
            </div>
            <ul className="mt-3 space-y-1.5 text-[13px] text-[var(--st-ink,#1A1917)]">
              {enabledCallSlots.length > 0 ? (
                enabledCallSlots.map((slot) => (
                  <li key={slot.id} className="flex items-center justify-between rounded-[10px] bg-white px-3 py-2">
                    <span className="font-medium">{slot.label}</span>
                    <span
                      className="font-semibold text-[var(--st-terracotta-deep,#B34120)]"
                      style={{ fontFamily: "var(--st-font-mono,'Spline Sans Mono'),monospace" }}
                    >
                      {formatTime12hIST(slot.time)}
                    </span>
                  </li>
                ))
              ) : (
                <li className="flex items-center justify-between rounded-[10px] bg-white px-3 py-2">
                  <span className="font-medium">Morning Check-in</span>
                  <span
                    className="font-semibold text-[var(--st-terracotta-deep,#B34120)]"
                    style={{ fontFamily: "var(--st-font-mono,'Spline Sans Mono'),monospace" }}
                  >
                    8:00 AM IST
                  </span>
                </li>
              )}
            </ul>
            {summary ? (
              <p className="mt-3 text-[12.5px] leading-5 text-[var(--st-grey,#5E5850)]">
                <strong className="text-[var(--st-ink,#1A1917)]">Next-week focus:</strong> {summary.metrics.doctorFocus}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
