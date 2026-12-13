"use client";

import Link from "next/link";
import { useMemo, useState, useEffect, useCallback } from "react";
import { Check, Loader2, Minus, Phone, Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { CALL_LANGUAGES } from "@/components/hydrogen/greetings";
import {
  PageTransition,
  PressSpring,
  Reveal,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion-primitives";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";
import { formatClock } from "@/lib/conversation/language";
import { defaultElderLimits } from "@/lib/conversation/limits";
import type { Elder, ElderLimits, SessionRecord } from "@/lib/types";
import { CallConfirmDialog } from "./call-confirm-dialog";
import {
  WEEKDAY_LABEL,
  WEEKDAY_ORDER,
  buildMorningPreviews,
  greetingIdFromElder,
  languageFromGreetingId,
  localeFromGreetingId,
  maskElderPhone,
  type WeekdayId,
} from "./schedule-utils";

const btn = "rounded-btn focus-visible:outline-none focus-visible:shadow-focus";
const card =
  "min-w-0 rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)] sm:p-6";

const THU_REST_KEY = "sahara-schedule-thu-rest";

function initialLimits(elder: Elder): ElderLimits {
  return { ...defaultElderLimits(elder.condition), ...elder.limits };
}

function defaultActiveDays(thuRest: boolean): Set<WeekdayId> {
  const set = new Set(WEEKDAY_ORDER);
  if (thuRest) set.delete("thu");
  return set;
}

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function SchedulePageContent({
  elder,
  sessions,
  onSaved,
}: {
  elder: Elder;
  sessions: SessionRecord[];
  onSaved: () => Promise<void>;
}) {
  const { pick } = useI18n();
  const reduced = useReducedMotion();

  const [time, setTime] = useState(elder.callTime);
  const [limits, setLimits] = useState<ElderLimits>(() => initialLimits(elder));
  const [greetingId, setGreetingId] = useState(() => greetingIdFromElder(elder));
  const [thuRest, setThuRest] = useState(true);
  const [activeDays, setActiveDays] = useState<Set<WeekdayId>>(() => defaultActiveDays(true));
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [toast, setToast] = useState<string | null>(null);

  const [callOpen, setCallOpen] = useState(false);
  const [calling, setCalling] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(THU_REST_KEY);
      if (stored === "0") {
        setThuRest(false);
        setActiveDays(new Set(WEEKDAY_ORDER));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const limitsBaseline = useMemo(() => initialLimits(elder), [elder]);
  const greetingBaseline = useMemo(() => greetingIdFromElder(elder), [elder]);
  const localeBaseline = elder.callLocale ?? localeFromGreetingId(greetingBaseline);

  const dirty =
    time !== elder.callTime ||
    JSON.stringify(limits) !== JSON.stringify(limitsBaseline) ||
    greetingId !== greetingBaseline ||
    localeFromGreetingId(greetingId) !== localeBaseline;

  const { mornings, nextCallLine } = useMemo(
    () => buildMorningPreviews({ callTime: time, sessions, thuRest, activeDays }),
    [time, sessions, thuRest, activeDays],
  );

  const maskedPhone = maskElderPhone(elder.phone);

  const toggleDay = (id: WeekdayId) => {
    if (thuRest && id === "thu") return;
    setActiveDays((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size <= 1) return prev;
        next.delete(id);
      } else next.add(id);
      return next;
    });
    setStatus("idle");
  };

  const toggleThuRest = () => {
    setThuRest((on) => {
      const next = !on;
      try {
        localStorage.setItem(THU_REST_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      setActiveDays((days) => {
        const copy = new Set(days);
        if (next) copy.delete("thu");
        else copy.add("thu");
        return copy;
      });
      return next;
    });
    setStatus("idle");
  };

  const save = async () => {
    setStatus("saving");
    setToast(null);
    const locale = localeFromGreetingId(greetingId);
    const language = languageFromGreetingId(greetingId);
    const res = await fetch("/api/elder", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...elder,
        callTime: time,
        limits,
        language,
        callLocale: locale,
      }),
    });
    if (res.ok) {
      setStatus("saved");
      const msg = pick(
        `Schedule saved. Next call at ${formatClock(time)} IST.`,
        `समय सेव हो गया। अगली कॉल ${formatClock(time)} IST पर।`,
      );
      setToast(msg);
      await onSaved();
    } else {
      setStatus("error");
    }
  };

  const placeCall = async () => {
    setCalling(true);
    setCallError(null);
    try {
      const res = await fetch("/api/calls", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { error?: string; detail?: string };
      if (!res.ok) {
        setCallError(body.detail || body.error || "The call could not be placed right now.");
        return;
      }
      setCallOpen(false);
      setToast(pick("A gentle check-in call is on its way to Papa ji.", "पापा जी को एक सौम्य कॉल जा रही है।"));
    } catch {
      setCallError("The call could not be placed right now.");
    } finally {
      setCalling(false);
    }
  };

  const bumpReps = useCallback((delta: number) => {
    setLimits((l) => {
      const next = Math.min(12, Math.max(3, l.maxReps + delta));
      return { ...l, maxReps: next };
    });
    setStatus("idle");
  }, []);

  return (
    <PageTransition>
      <div className="mx-auto w-full min-w-0 max-w-[1240px] space-y-6 lg:space-y-8">
        <header className="min-w-0 space-y-2">
          <h1 className="font-display text-h3 font-semibold tracking-tight text-ink sm:text-h2">
            {pick("Papa ji's morning call", "पापा जी की सुबह की कॉल")}
          </h1>
          <p className="font-devanagari text-body text-ink-3">
            {pick("Indore · IST · keypad phone friendly", "इंदौर · IST · कीपैड फ़ोन के लिए सुविधाजनक")}
          </p>
        </header>

        <StaggerList className="grid min-w-0 gap-4 lg:grid-cols-2 lg:gap-6">
          <StaggerItem className="min-w-0">
            <section className={card} aria-labelledby="call-time-heading">
              <h2 id="call-time-heading" className="font-display text-title font-semibold text-ink">
                {pick("Daily call time", "रोज़ कॉल का समय")}
              </h2>
              <p className="mt-1 text-body text-ink-2">
                {pick(
                  "Sahara rings Papa ji at this time every active morning.",
                  "सहारा इसी समय पर हर सक्रिय सुबह पापा जी को कॉल करती है।",
                )}
              </p>

              <motion.div
                className="mt-5 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end"
                layout={!reduced}
              >
                <label className="min-w-0 flex-1">
                  <span className="text-caption font-bold uppercase tracking-wide text-ink-3">
                    {pick("Time in Indore (IST)", "इंदौर समय (IST)")}
                  </span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => {
                      setTime(e.target.value);
                      setStatus("idle");
                    }}
                    className="mt-2 flex min-h-12 w-full min-w-0 rounded-tile border border-rule bg-paper px-4 text-h3 font-mono tabular-nums text-ink focus-visible:outline-none focus-visible:shadow-focus"
                    aria-describedby="call-time-spoken"
                  />
                </label>
                <p id="call-time-spoken" className="text-lead font-semibold text-terracotta sm:pb-1">
                  {formatClock(time)}
                </p>
              </motion.div>

              <fieldset className="mt-6">
                <legend className="text-caption font-bold uppercase tracking-wide text-ink-3">
                  {pick("Every morning", "हर सुबह")}
                </legend>
                <motion.div className="mt-3 flex min-w-0 flex-wrap gap-2" layout={!reduced}>
                  {WEEKDAY_ORDER.map((id) => {
                    const on = activeDays.has(id);
                    const rest = thuRest && id === "thu";
                    return (
                      <PressSpring
                        key={id}
                        type="button"
                        disabled={rest}
                        aria-pressed={on && !rest}
                        onClick={() => toggleDay(id)}
                        className={cn(
                          "min-h-11 min-w-11 px-3 text-body font-bold transition-colors",
                          rest && "cursor-not-allowed border border-dashed border-rule bg-paper-2 text-ink-3",
                          !rest && on && "border-terracotta bg-terracotta-50 text-terracotta-dark",
                          !rest && !on && "border border-rule bg-paper text-ink-2",
                        )}
                      >
                        {WEEKDAY_LABEL[id]}
                      </PressSpring>
                    );
                  })}
                </motion.div>
              </fieldset>

              <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 rounded-tile border border-rule bg-paper-2 px-4 py-2">
                <input
                  type="checkbox"
                  checked={thuRest}
                  onChange={toggleThuRest}
                  className="size-5 accent-terracotta"
                />
                <span className="text-body text-ink">
                  {pick("Thursday rest (gentle day)", "गुरुवार आराम (हल्का दिन)")}
                </span>
              </label>

              <p className="mt-4 text-caption text-ink-3">
                {pick(
                  "Works well on simple keypad phones — Sahara listens for keypad tones too.",
                  "साधारण कीपैड फ़ोन पर भी ठीक — सहारा कीपैड टोन भी सुनती है।",
                )}
              </p>

              <div className="mt-5 rounded-tile border border-rule bg-paper-2 p-4">
                <p className="text-caption font-bold uppercase tracking-wide text-ink-3">
                  {pick("Call Papa ji's own phone", "पापा जी के अपने फ़ोन पर कॉल")}
                </p>
                <p className="mt-1 font-mono text-lead tabular-nums text-ink">{maskedPhone}</p>
              </div>
            </section>
          </StaggerItem>

          <StaggerItem className="min-w-0">
            <section className={card} aria-labelledby="week-preview-heading">
              <h2 id="week-preview-heading" className="font-display text-title font-semibold text-ink">
                {pick("Next seven mornings", "अगली सात सुबहें")}
              </h2>
              {nextCallLine ? (
                <p className="mt-1 text-body font-semibold text-neem-700">{nextCallLine}</p>
              ) : (
                <p className="mt-1 text-body text-ink-2">
                  {pick("Pick at least one morning above.", "ऊपर कम से कम एक सुबह चुनें।")}
                </p>
              )}
              <ol className="mt-5 space-y-2">
                {mornings.map((m) => (
                  <motion.li
                    key={m.dateKey}
                    layout={!reduced}
                    className={cn(
                      "flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-tile border px-4 py-2",
                      m.status === "completed" && "border-neem/30 bg-neem-50",
                      m.status === "upcoming" && "border-terracotta/25 bg-terracotta-50/60",
                      m.status === "rest" && "border-rule bg-paper-2 text-ink-3",
                      m.status === "missed" && "border-rule bg-sheet",
                    )}
                  >
                    <span className="min-w-0 truncate text-body font-medium text-ink">{m.label}</span>
                    <StatusPill status={m.status} />
                  </motion.li>
                ))}
              </ol>
            </section>
          </StaggerItem>

          <StaggerItem className="min-w-0 lg:col-span-2">
            <section className={card} aria-labelledby="limits-heading">
              <h2 id="limits-heading" className="font-display text-title font-semibold text-ink">
                {pick("Safe movement limits", "सुरक्षित हरकत की सीमाएँ")}
              </h2>
              <p className="mt-1 text-body text-ink-2">
                {pick("Set with Dr. Neha Mehta · Week 3 · Knee & Mobility", "डॉ. नेहा मेहता के साथ · सप्ताह ३ · घुटना और गति")}
              </p>
              <p className="mt-2 text-caption text-ink-3">
                {pick(
                  "Sahara skips moves that do not match these on every call.",
                  "सहारा हर कॉल पर इनके मुताबिक कसरत चुनती है।",
                )}
              </p>
              <ul className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2">
                <LimitRow
                  checked={limits.seatedOnly}
                  onChange={(seatedOnly) => {
                    setLimits((l) => ({ ...l, seatedOnly }));
                    setStatus("idle");
                  }}
                  label={pick("Seated moves only", "सिर्फ़ बैठकर कसरत")}
                />
                <LimitRow
                  checked={limits.noOverhead}
                  onChange={(noOverhead) => {
                    setLimits((l) => ({ ...l, noOverhead }));
                    setStatus("idle");
                  }}
                  label={pick("No overhead arm raises", "हाथ ऊपर उठाने वाली कसरत नहीं")}
                />
                <LimitRow
                  checked={limits.recentSurgery}
                  onChange={(recentSurgery) => {
                    setLimits((l) => ({ ...l, recentSurgery }));
                    setStatus("idle");
                  }}
                  label={pick("Recent surgery — extra caution", "हाल की सर्जरी — ज़्यादा सावधानी")}
                />
                <LimitRow
                  checked={limits.kneeReplacement}
                  onChange={(kneeReplacement) => {
                    setLimits((l) => ({ ...l, kneeReplacement }));
                    setStatus("idle");
                  }}
                  label={pick("Knee replacement precautions", "घुटना प्रत्यारोपण सावधानी")}
                />
              </ul>

              <div className="mt-6 flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-tile border border-rule bg-paper-2 p-4">
                <div>
                  <p className="text-body font-bold text-ink">{pick("Max reps per move", "हर कसरत में अधिकतम दोहराव")}</p>
                  <p className="text-caption text-ink-3">{pick("Between 3 and 12", "३ से १२ के बीच")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <PressSpring
                    type="button"
                    aria-label={pick("Fewer reps", "कम दोहराव")}
                    onClick={() => bumpReps(-1)}
                    disabled={limits.maxReps <= 3}
                    className={`${btn} flex size-11 items-center justify-center border border-rule bg-sheet text-ink disabled:opacity-40`}
                  >
                    <Minus className="size-5" aria-hidden />
                  </PressSpring>
                  <span className="flex min-w-[3rem] justify-center font-mono text-h3 tabular-nums text-ink" aria-live="polite">
                    {limits.maxReps}
                  </span>
                  <PressSpring
                    type="button"
                    aria-label={pick("More reps", "ज़्यादा दोहराव")}
                    onClick={() => bumpReps(1)}
                    disabled={limits.maxReps >= 12}
                    className={`${btn} flex size-11 items-center justify-center border border-rule bg-sheet text-ink disabled:opacity-40`}
                  >
                    <Plus className="size-5" aria-hidden />
                  </PressSpring>
                </div>
              </div>
            </section>
          </StaggerItem>

          <StaggerItem className="min-w-0 lg:col-span-2">
            <section className={card} aria-labelledby="language-heading">
              <h2 id="language-heading" className="font-display text-title font-semibold text-ink">
                {pick("Language Sahara speaks", "भाषा जिसमें सहारा बोलती है")}
              </h2>
              <p className="mt-1 text-body text-ink-2">
                {pick("Morning greeting and cues on the call.", "कॉल पर सुबह का अभिवादन और संकेत।")}
              </p>
              <motion.div className="mt-4 flex min-w-0 flex-wrap gap-2" layout={!reduced}>
                {CALL_LANGUAGES.map((lang) => {
                  const selected = greetingId === lang.id;
                  return (
                    <PressSpring
                      key={lang.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setGreetingId(lang.id);
                        setStatus("idle");
                      }}
                      className={cn(
                        "min-h-11 min-w-11 px-4 text-body font-bold",
                        selected
                          ? "border-terracotta bg-terracotta text-sheet"
                          : "border border-rule bg-paper text-ink-2",
                      )}
                      style={{ fontFamily: "var(--font-devanagari)" }}
                    >
                      {lang.label}
                    </PressSpring>
                  );
                })}
              </motion.div>
            </section>
          </StaggerItem>
        </StaggerList>

        <Reveal>
          <motion.div
            className="sticky bottom-[calc(var(--family-mobile-nav-height,4.5rem)+0.75rem)] z-20 flex min-w-0 flex-col gap-3 rounded-card border border-rule bg-sheet/95 p-4 shadow-warm backdrop-blur-sm sm:static sm:flex-row sm:items-center sm:justify-between sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none"
            layout={!reduced}
          >
            <div className="min-w-0 flex-1 space-y-1">
              {status === "error" ? (
                <p className="text-body text-laal" role="alert">
                  {pick("Could not save. Check your connection and try again.", "सेव नहीं हुआ। कनेक्शन जाँचकर फिर कोशिश करें।")}
                </p>
              ) : dirty ? (
                <p className="text-body text-ink-2">{pick("You have unsaved changes.", "बदलाव अभी सेव नहीं हुए।")}</p>
              ) : (
                <p className="text-body text-ink-3">{pick("All changes saved.", "सब सेव है।")}</p>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:justify-end">
              <PressSpring
                type="button"
                onClick={() => {
                  setCallError(null);
                  setCallOpen(true);
                }}
                className={`${btn} inline-flex min-h-12 items-center justify-center gap-2 border border-rule bg-paper px-5 text-body font-bold text-ink`}
              >
                <Phone className="size-5 text-neem" aria-hidden />
                {pick("Call Papa ji now", "अभी पापा जी को कॉल करें")}
              </PressSpring>
              <PressSpring
                type="button"
                disabled={status === "saving" || !time || !dirty}
                onClick={() => void save()}
                data-testid="schedule-save"
                className={`${btn} inline-flex min-h-12 min-w-[12rem] items-center justify-center gap-2 bg-terracotta px-6 text-body font-bold text-sheet disabled:opacity-50`}
              >
                {status === "saving" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
                {pick("Save schedule", "समय सेव करें")}
              </PressSpring>
            </div>
          </motion.div>
        </Reveal>

        <div
          role="status"
          aria-live="polite"
          className={cn(
            "pointer-events-none fixed inset-x-4 bottom-[calc(var(--family-mobile-nav-height,4.5rem)+5.5rem)] z-30 mx-auto max-w-md rounded-tile border border-neem/30 bg-neem-50 px-4 py-3 text-center text-body font-semibold text-neem-700 shadow-warm transition-opacity duration-240 sm:bottom-8",
            toast ? "opacity-100" : "opacity-0",
          )}
        >
          {toast ?? ""}
        </div>

        <CallConfirmDialog
          open={callOpen}
          maskedPhone={maskedPhone}
          pending={calling}
          error={callError}
          onClose={() => setCallOpen(false)}
          onConfirm={() => void placeCall()}
        />
      </div>
    </PageTransition>
  );
}

function StatusPill({ status }: { status: "completed" | "upcoming" | "rest" | "missed" }) {
  const { pick } = useI18n();
  if (status === "completed") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-caption font-bold text-neem-700">
        <Check className="size-4" aria-hidden />
        {pick("Completed", "पूर्ण")}
      </span>
    );
  }
  if (status === "upcoming") {
    return <span className="shrink-0 text-caption font-bold text-terracotta">{pick("Upcoming", "आने वाला")}</span>;
  }
  if (status === "rest") {
    return <span className="shrink-0 text-caption font-bold text-ink-3">{pick("Rest", "आराम")}</span>;
  }
  return <span className="shrink-0 text-caption font-bold text-ink-3">{pick("No call", "कॉल नहीं")}</span>;
}

function LimitRow({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <li className="list-none">
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-tile border border-rule bg-paper px-4 py-3 has-[:focus-visible]:shadow-focus">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 size-5 shrink-0 accent-terracotta"
        />
        <span className="text-body text-ink">{label}</span>
      </label>
    </li>
  );
}

export function ScheduleEmpty({ onRetry }: { onRetry?: () => void }) {
  const { pick, t } = useI18n();
  return (
    <div className="mx-auto max-w-lg px-5 py-16 text-center">
      <h1 className="font-display text-title font-semibold text-ink">
        {pick("Papa ji's morning call", "पापा जी की सुबह की कॉल")}
      </h1>
      <p className="mt-3 text-body text-ink-2">{t("dataScreen.scheduleEmptyBody")}</p>
      <Link href="/signup" className={cn(buttonVariants(), `${btn} mt-6 inline-flex min-h-12`)}>
        {t("auth.createAccount")}
      </Link>
      {onRetry ? (
        <PressSpring type="button" onClick={onRetry} className={`${btn} mt-3 block w-full min-h-12 border border-rule bg-paper text-body font-bold text-ink`}>
          {pick("Try again", "फिर कोशिश करें")}
        </PressSpring>
      ) : null}
    </div>
  );
}

export function ScheduleLoading() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1240px] space-y-4">
      <div className="h-14 animate-pulse rounded-card bg-paper-2" />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-card bg-paper-2" />
        <div className="h-72 animate-pulse rounded-card bg-paper-2" />
      </div>
      <div className="h-48 animate-pulse rounded-card bg-paper-2" />
    </div>
  );
}