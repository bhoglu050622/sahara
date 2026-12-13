"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  Loader2,
  MessageCircle,
  Phone,
  ShieldAlert,
  Sparkles,
  Upload,
  Video,
} from "lucide-react";
import {
  formatTime12hIST,
  type AnalyzedCarePlan,
  type CarePlanCallSlot,
  type CarePlanRecord,
} from "@/v4/reports/types";
import { cn } from "@/lib/utils";

const CARD = "rounded-[24px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)]";
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-terracotta,#D95D39)] focus-visible:ring-offset-2";

const SAMPLE_PREVIEW_TEXT = [
  "CLINICAL PHYSIOTHERAPY PROGRESS NOTE — WEEK 3 POST-TKR (RIGHT KNEE)",
  "Clinician: Dr. Neha Mehta, MPT Ortho · Indore Ortho & Mobility Clinic",
  "Member: Shyam Sundar Prasad (Papa ji), 72M, Indore · Family: Rohit Prasad (Bengaluru)",
  "Status: Right knee flexion 95°, extension lag <5°, mild evening stiffness.",
  "Precautions: Seated-only exercises; no deep squats or floor sitting; stop immediately on sharp pain (>4/10) or dizziness.",
  "Daily Routine: Seated Knee Extensions (8×2), Ankle Pumps (10×2), Gentle Heel Slides (8×2), Seated Arm Raises (8×1).",
  "Schedule: Morning 8:00 AM IST & Evening 5:30 PM IST voice check-ins + Sunday 7:00 PM IST family WhatsApp digest.",
].join("\n");

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export function ParentReportStudio({
  embeddedInFamily = false,
}: {
  embeddedInFamily?: boolean;
}) {
  const [notes, setNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [draftPlan, setDraftPlan] = useState<AnalyzedCarePlan | null>(null);
  const [analysisSource, setAnalysisSource] = useState<"gemini" | "fallback">("fallback");
  const [activePlan, setActivePlan] = useState<CarePlanRecord | null>(null);
  const [activatedBanner, setActivatedBanner] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v4/reports/care-plan", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { carePlan?: CarePlanRecord | null } | null) => {
        if (!cancelled && body?.carePlan) {
          setActivePlan(body.carePlan);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const handleFileChange = (file: File | null) => {
    setError(null);
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }
    setSelectedFile(file);
    if (file && file.type.startsWith("image/")) {
      setImagePreviewUrl(URL.createObjectURL(file));
    }
  };

  const runAnalysis = useCallback(
    async (opts: { useSample?: boolean } = {}) => {
      setError(null);
      setActivatedBanner(false);
      setAnalyzing(true);
      try {
        let res: Response;
        if (opts.useSample) {
          setNotes(SAMPLE_PREVIEW_TEXT);
          setSelectedFile(null);
          res = await fetch("/api/v4/reports/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ useSample: true }),
          });
        } else if (selectedFile) {
          const form = new FormData();
          form.append("file", selectedFile);
          if (notes.trim()) form.append("notes", notes.trim());
          res = await fetch("/api/v4/reports/analyze", {
            method: "POST",
            body: form,
          });
        } else {
          res = await fetch("/api/v4/reports/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ notes: notes.trim() }),
          });
        }

        const body = (await res.json().catch(() => ({}))) as {
          plan?: AnalyzedCarePlan;
          source?: "gemini" | "fallback";
          error?: { message?: string };
        };

        if (!res.ok || !body.plan) {
          setError(body.error?.message || "Please upload a report file, paste clinical notes, or try the sample report.");
          return;
        }

        setDraftPlan(body.plan);
        setAnalysisSource(body.source ?? "fallback");
        window.setTimeout(() => {
          reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      } catch {
        setError("Could not reach the report analyzer right now. Please try again.");
      } finally {
        setAnalyzing(false);
      }
    },
    [notes, selectedFile],
  );

  const updateCallSlot = (id: string, patch: Partial<CarePlanCallSlot>) => {
    setDraftPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        callSchedule: prev.callSchedule.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)),
      };
    });
  };

  const handleActivate = async () => {
    if (!draftPlan) return;
    setError(null);
    setActivating(true);
    try {
      const res = await fetch("/api/v4/reports/care-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: draftPlan,
          source: analysisSource,
          reportFileName: selectedFile?.name || "Dr_Neha_Mehta_Week3_Knee_Mobility_Report.txt",
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        carePlan?: CarePlanRecord;
        error?: { message?: string };
      };
      if (!res.ok || !body.carePlan) {
        setError(body.error?.message || "Could not save the care plan. Please try again.");
        return;
      }
      setActivePlan(body.carePlan);
      setActivatedBanner(true);
    } catch {
      setError("Could not save the care plan right now. Please try again.");
    } finally {
      setActivating(false);
    }
  };

  const whatsappHref = "/family/whatsapp";
  const dashboardHref = "/family";

  return (
    <div className="min-w-0 space-y-6 text-[var(--st-ink,#1A1917)] sm:space-y-8">
      {/* Header hero */}
      <section className={cn(CARD, "p-5 sm:p-8")}>
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] px-3.5 py-1 text-[13px] font-semibold text-[var(--st-terracotta-deep,#B34120)]">
              <Sparkles className="size-4" aria-hidden />
              Gemini 2.5 Flash Report Analysis
            </span>
            <h1
              className="text-[28px] font-semibold leading-[36px] tracking-[-0.25px] sm:text-[38px] sm:leading-[46px]"
              style={{ fontFamily: "var(--st-font-serif,'Playfair Display'),Georgia,serif" }}
            >
              Add your parent&apos;s report
            </h1>
            <p className="text-[16px] leading-7 text-[var(--st-grey,#5E5850)]">
              Upload a discharge note or physiotherapy report for{" "}
              <strong className="font-semibold text-[var(--st-ink,#1A1917)]">
                Papa ji (Shyam Sundar Prasad, 72 · Indore)
              </strong>
              . Sahara extracts safe daily exercises, binds Stop-9 safety guardrails, and schedules voice calls plus
              WhatsApp digests for <strong className="font-semibold text-[var(--st-ink,#1A1917)]">Rohit Prasad</strong>.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href={whatsappHref}
              className={cn(
                "inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-5 text-[14px] font-semibold text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-stone,#F2ECE3)]",
                FOCUS,
              )}
            >
              <MessageCircle className="size-4 text-[var(--st-sage,#2E7D5B)]" aria-hidden />
              Family WhatsApp Hub
            </Link>
            {!embeddedInFamily ? (
              <Link
                href={dashboardHref}
                className={cn(
                  "inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] px-5 text-[14px] font-semibold text-[var(--st-terracotta-deep,#B34120)] hover:bg-[var(--st-terracotta-soft,#FFEDE8)]",
                  FOCUS,
                )}
              >
                Family Overview
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* Active care plan summary if already persisted */}
      {activePlan ? (
        <section
          aria-label="Active care plan"
          className="rounded-[24px] border border-[var(--st-sage,#2E7D5B)]/40 bg-[var(--st-sage-soft,#E7F4EE)] p-5 sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--st-sage,#2E7D5B)]">
                <CheckCircle2 className="size-4" aria-hidden />
                Active Care Plan &amp; Schedule
              </div>
              <h2 className="text-[19px] font-semibold text-[var(--st-ink,#1A1917)]">
                {activePlan.reportTitle} · {activePlan.clinicianName}
              </h2>
              <p className="text-[14px] leading-6 text-[var(--st-grey,#5E5850)]">
                Scheduled calls:{" "}
                <strong className="font-semibold text-[var(--st-ink,#1A1917)]">
                  {activePlan.callSchedule
                    .filter((s) => s.enabled)
                    .map((s) => `${s.label} (${formatTime12hIST(s.time)})`)
                    .join(" · ") || "Paused"}
                </strong>
                {" · "}
                WhatsApp:{" "}
                <strong className="font-semibold text-[var(--st-ink,#1A1917)]">
                  {activePlan.whatsappSchedule.postSessionUpdate ? "Daily post-session" : "Daily off"}
                  {activePlan.whatsappSchedule.weeklySummaryEnabled
                    ? ` + ${activePlan.whatsappSchedule.weeklySummaryDay} ${formatTime12hIST(activePlan.whatsappSchedule.weeklySummaryTime)} AI Weekly Summary`
                    : ""}
                </strong>
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link
                href={whatsappHref}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--st-sage,#2E7D5B)] px-5 text-[14px] font-semibold text-white hover:opacity-95",
                  FOCUS,
                )}
              >
                <MessageCircle className="size-4" aria-hidden />
                Open WhatsApp Digest
              </Link>
              <Link
                href="/app/video-call"
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--st-sage,#2E7D5B)]/40 bg-white px-5 text-[14px] font-semibold text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-alabaster,#FAF7F2)]",
                  FOCUS,
                )}
              >
                <Video className="size-4 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />
                Start Guided Call
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Step 1: Upload / Paste / 1-tap sample */}
      <section className={cn(CARD, "p-5 sm:p-7")} aria-labelledby="upload-report-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--st-terracotta-deep,#B34120)]">
              Step 1 · Share medical or physiotherapy report
            </p>
            <h2 id="upload-report-heading" className="mt-1 text-[22px] font-semibold leading-7">
              Upload a PDF, photo, or paste clinical notes
            </h2>
          </div>

          <button
            type="button"
            disabled={analyzing}
            onClick={() => void runAnalysis({ useSample: true })}
            data-testid="try-sample-report"
            className={cn(
              "inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] px-5 py-2.5 text-[14px] font-semibold text-[var(--st-terracotta-deep,#B34120)] transition-colors hover:bg-[var(--st-terracotta,#D95D39)] hover:text-white disabled:opacity-50",
              FOCUS,
            )}
          >
            <FileText className="size-4 shrink-0" aria-hidden />
            Try Dr. Neha Mehta&apos;s Week-3 Knee &amp; Mobility Report
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* File upload dropzone */}
          <div className="lg:col-span-5">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0] ?? null;
                if (file) handleFileChange(file);
              }}
              className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-[20px] border-2 border-dashed border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-6 text-center transition-colors hover:border-[var(--st-terracotta,#D95D39)]"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,application/pdf,image/jpeg,image/png,image/webp,text/plain"
                className="sr-only"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
              <span className="grid size-12 place-items-center rounded-full bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]">
                <Upload className="size-6" aria-hidden />
              </span>
              <p className="mt-3 text-[15px] font-semibold text-[var(--st-ink,#1A1917)]">
                {selectedFile ? selectedFile.name : "Drop report PDF or phone photo here"}
              </p>
              <p className="mt-1 text-[13px] text-[var(--st-grey,#5E5850)]">
                {selectedFile
                  ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB · Ready for Gemini analysis`
                  : "Supports PDF, JPG, PNG, WebP, or plain text (up to 10 MB)"}
              </p>
              {imagePreviewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imagePreviewUrl}
                  alt="Uploaded report preview"
                  className="mt-3 max-h-28 rounded-[12px] border border-[var(--st-sand,#E6DDD2)] object-contain"
                />
              ) : null}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-white px-4 text-[14px] font-semibold text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-stone,#F2ECE3)]",
                    FOCUS,
                  )}
                >
                  {selectedFile ? "Replace file" : "Choose file"}
                </button>
                {selectedFile ? (
                  <button
                    type="button"
                    onClick={() => handleFileChange(null)}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-[var(--st-grey,#5E5850)] hover:text-[var(--st-ink,#1A1917)]",
                      FOCUS,
                    )}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Clinical notes textarea */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            <label htmlFor="clinical-notes-input" className="text-[14px] font-semibold text-[var(--st-ink,#1A1917)]">
              Or paste doctor / physiotherapist notes
            </label>
            <textarea
              id="clinical-notes-input"
              rows={7}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste discharge summary, knee flexion goals, precautions, or exercise counts from Dr. Neha Mehta..."
              className="w-full flex-1 rounded-[18px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4 text-[15px] leading-6 text-[var(--st-ink,#1A1917)] placeholder:text-[var(--st-grey,#5E5850)] focus:border-[var(--st-terracotta,#D95D39)] focus:outline-none focus:ring-2 focus:ring-[var(--st-terracotta,#D95D39)]/25"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[13px] text-[var(--st-grey,#5E5850)]">
                Sahara never prescribes medication — it converts clinician guidance into safe daily cues &amp; Stop-9
                guardrails.
              </p>
              <button
                type="button"
                disabled={analyzing || (!selectedFile && !notes.trim())}
                onClick={() => void runAnalysis()}
                data-testid="analyze-report-btn"
                className={cn(
                  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--st-terracotta-deep,#B34120)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#93361A] disabled:cursor-not-allowed disabled:opacity-50",
                  FOCUS,
                )}
              >
                {analyzing ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Sparkles className="size-5" aria-hidden />}
                {analyzing ? "Analyzing report…" : "Analyze report with Gemini"}
              </button>
            </div>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-[14px] border border-[var(--st-crimson,#C62828)]/30 bg-[var(--st-crimson-soft,#FDECEC)] px-4 py-3 text-[14px] font-medium text-[var(--st-crimson,#C62828)]"
          >
            {error}
          </p>
        ) : null}
      </section>

      {/* Step 2: Review analyzed care plan & customize schedule */}
      {draftPlan ? (
        <div ref={reviewRef} className="space-y-6" data-testid="analyzed-care-plan">
          {/* Summary + Precautions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className={cn(CARD, "p-5 sm:p-7 lg:col-span-7")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--st-sage,#2E7D5B)]">
                  Step 2 · Structured Care Plan
                </p>
                <span className="rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-3 py-1 text-[12px] font-medium text-[var(--st-grey,#5E5850)]">
                  {analysisSource === "gemini" ? "Analyzed by Gemini 2.5 Flash" : "Structured Clinical Plan"}
                </span>
              </div>
              <h2
                className="mt-2 text-[24px] font-semibold leading-8"
                style={{ fontFamily: "var(--st-font-serif,'Playfair Display'),Georgia,serif" }}
              >
                {draftPlan.reportTitle}
              </h2>
              <p className="mt-1 text-[14px] font-medium text-[var(--st-grey,#5E5850)]">
                Clinician: <strong className="text-[var(--st-ink,#1A1917)]">{draftPlan.clinicianName}</strong> · Papa ji
                (Shyam Sundar Prasad, 72, Indore)
              </p>
              <p className="mt-4 rounded-[16px] bg-[var(--st-alabaster,#FAF7F2)] p-4 text-[15px] leading-7 text-[var(--st-ink,#1A1917)]">
                {draftPlan.patientSummary}
              </p>
            </section>

            {/* Stop-9 Safety Guardrails (crimson reserved strictly for Stop-9 / pain alerts) */}
            <section
              className="rounded-[24px] border border-[var(--st-crimson,#C62828)]/30 bg-[var(--st-crimson-soft,#FDECEC)]/60 p-5 sm:p-7 lg:col-span-5"
              aria-labelledby="precautions-heading"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--st-crimson,#C62828)] text-white">
                  <ShieldAlert className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 id="precautions-heading" className="text-[18px] font-semibold text-[var(--st-ink,#1A1917)]">
                    Stop-9 Safety Guardrails
                  </h3>
                  <p className="text-[13px] font-medium text-[var(--st-crimson,#C62828)]">
                    &lt;50ms instant halt · Immediate Rohit alert
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-6 text-[var(--st-ink,#1A1917)]">
                {draftPlan.precautions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 size-2 shrink-0 rounded-full bg-[var(--st-crimson,#C62828)]"
                      aria-hidden
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Daily Guided Exercises */}
          <section className={cn(CARD, "p-5 sm:p-7")} aria-labelledby="exercises-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-full bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]">
                  <Activity className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 id="exercises-heading" className="text-[20px] font-semibold leading-7">
                    Safe Daily Guided Exercises
                  </h3>
                  <p className="text-[14px] text-[var(--st-grey,#5E5850)]">
                    Gentle rep targets and voice-companion cues in English &amp; Hindi
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[var(--st-stone,#F2ECE3)] px-3.5 py-1 text-[13px] font-semibold text-[var(--st-ink,#1A1917)]">
                {draftPlan.exercises.length} movements
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {draftPlan.exercises.map((ex, idx) => (
                <article
                  key={`${ex.name}-${idx}`}
                  className="flex flex-col justify-between gap-3 rounded-[18px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4 sm:p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-[17px] font-semibold text-[var(--st-ink,#1A1917)]">{ex.name}</h4>
                      <span
                        className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-[var(--st-terracotta-deep,#B34120)]"
                        style={{ fontFamily: "var(--st-font-mono,'Spline Sans Mono'),monospace" }}
                      >
                        {ex.reps} reps × {ex.sets} {ex.sets === 1 ? "set" : "sets"}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-medium text-[var(--st-sage,#2E7D5B)]">{ex.pacing}</p>
                    <p className="mt-2.5 text-[14px] leading-6 text-[var(--st-ink,#1A1917)]">&ldquo;{ex.cue}&rdquo;</p>
                    {ex.cueHi ? (
                      <p className="mt-1.5 text-[14px] leading-6 text-[var(--st-grey,#5E5850)]" lang="hi">
                        &ldquo;{ex.cueHi}&rdquo;
                      </p>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Schedule Customization: Voice Calls + WhatsApp Cadence */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Voice-call schedule editor */}
            <section className={cn(CARD, "p-5 sm:p-7")} aria-labelledby="call-schedule-heading">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-full bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]">
                  <CalendarClock className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 id="call-schedule-heading" className="text-[19px] font-semibold">
                    Daily Voice-Call Companion Schedule
                  </h3>
                  <p className="text-[13px] text-[var(--st-grey,#5E5850)]">
                    Toggle or adjust Papa ji&apos;s daily IST check-in times
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {draftPlan.callSchedule.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4"
                  >
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={slot.enabled}
                        onChange={(e) => updateCallSlot(slot.id, { enabled: e.target.checked })}
                        className="size-5 accent-[var(--st-terracotta-deep,#B34120)]"
                      />
                      <div>
                        <span className="block text-[15px] font-semibold text-[var(--st-ink,#1A1917)]">
                          {slot.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[12px] text-[var(--st-grey,#5E5850)]">
                          <Phone className="size-3.5" aria-hidden />
                          {formatTime12hIST(slot.time)} · Keypad or browser
                        </span>
                      </div>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        aria-label={`${slot.label} time`}
                        value={slot.time}
                        onChange={(e) => updateCallSlot(slot.id, { time: e.target.value })}
                        className="min-h-10 rounded-[12px] border border-[var(--st-sand,#E6DDD2)] bg-white px-3 text-[14px] font-medium text-[var(--st-ink,#1A1917)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* WhatsApp cadence editor */}
            <section className={cn(CARD, "p-5 sm:p-7")} aria-labelledby="wa-cadence-heading">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-full bg-[var(--st-sage-soft,#E7F4EE)] text-[var(--st-sage,#2E7D5B)]">
                  <MessageCircle className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 id="wa-cadence-heading" className="text-[19px] font-semibold">
                    WhatsApp Family Care Cadence
                  </h3>
                  <p className="text-[13px] text-[var(--st-grey,#5E5850)]">
                    Automatic updates for Rohit Prasad (Bengaluru) &amp; Dr. Neha Mehta
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4">
                  <div>
                    <span className="block text-[15px] font-semibold text-[var(--st-ink,#1A1917)]">
                      Daily post-session WhatsApp update
                    </span>
                    <span className="text-[13px] text-[var(--st-grey,#5E5850)]">
                      Sent right after Papa ji finishes his morning or evening check-in
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftPlan.whatsappSchedule.postSessionUpdate}
                    onChange={(e) =>
                      setDraftPlan((prev) =>
                        prev
                          ? {
                              ...prev,
                              whatsappSchedule: {
                                ...prev.whatsappSchedule,
                                postSessionUpdate: e.target.checked,
                              },
                            }
                          : prev,
                      )
                    }
                    className="size-5 shrink-0 accent-[var(--st-sage,#2E7D5B)]"
                  />
                </label>

                <div className="space-y-3 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4">
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <div>
                      <span className="block text-[15px] font-semibold text-[var(--st-ink,#1A1917)]">
                        AI Weekly Care Summary
                      </span>
                      <span className="text-[13px] text-[var(--st-grey,#5E5850)]">
                        Synthesizes adherence, reps, Stop-9 alerts &amp; next-week physio focus
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={draftPlan.whatsappSchedule.weeklySummaryEnabled}
                      onChange={(e) =>
                        setDraftPlan((prev) =>
                          prev
                            ? {
                                ...prev,
                                whatsappSchedule: {
                                  ...prev.whatsappSchedule,
                                  weeklySummaryEnabled: e.target.checked,
                                },
                              }
                            : prev,
                        )
                      }
                      className="size-5 shrink-0 accent-[var(--st-sage,#2E7D5B)]"
                    />
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <select
                      aria-label="Weekly summary day"
                      value={draftPlan.whatsappSchedule.weeklySummaryDay}
                      onChange={(e) =>
                        setDraftPlan((prev) =>
                          prev
                            ? {
                                ...prev,
                                whatsappSchedule: {
                                  ...prev.whatsappSchedule,
                                  weeklySummaryDay: e.target.value as (typeof DAYS)[number],
                                },
                              }
                            : prev,
                        )
                      }
                      className="min-h-10 rounded-[12px] border border-[var(--st-sand,#E6DDD2)] bg-white px-3 text-[14px] font-medium"
                    >
                      {DAYS.map((day) => (
                        <option key={day} value={day}>
                          Every {day}
                        </option>
                      ))}
                    </select>
                    <input
                      type="time"
                      aria-label="Weekly summary time"
                      value={draftPlan.whatsappSchedule.weeklySummaryTime}
                      onChange={(e) =>
                        setDraftPlan((prev) =>
                          prev
                            ? {
                                ...prev,
                                whatsappSchedule: {
                                  ...prev.whatsappSchedule,
                                  weeklySummaryTime: e.target.value,
                                },
                              }
                            : prev,
                        )
                      }
                      className="min-h-10 rounded-[12px] border border-[var(--st-sand,#E6DDD2)] bg-white px-3 text-[14px] font-medium"
                    />
                    <span className="text-[12px] font-medium text-[var(--st-grey,#5E5850)]">IST</span>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4">
                  <div>
                    <span className="block text-[15px] font-semibold text-[var(--st-ink,#1A1917)]">
                      Copy Dr. Neha Mehta (MPT Ortho)
                    </span>
                    <span className="text-[13px] text-[var(--st-grey,#5E5850)]">
                      Include weekly clinical summary before Monday review
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftPlan.whatsappSchedule.includePhysio}
                    onChange={(e) =>
                      setDraftPlan((prev) =>
                        prev
                          ? {
                              ...prev,
                              whatsappSchedule: {
                                ...prev.whatsappSchedule,
                                includePhysio: e.target.checked,
                              },
                            }
                          : prev,
                      )
                    }
                    className="size-5 shrink-0 accent-[var(--st-sage,#2E7D5B)]"
                  />
                </label>
              </div>
            </section>
          </div>

          {/* Activate CTA bar */}
          <section className={cn(CARD, "flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6")}>
            <div>
              <h3 className="text-[18px] font-semibold text-[var(--st-ink,#1A1917)]">
                Ready to activate Papa ji&apos;s care plan?
              </h3>
              <p className="text-[14px] text-[var(--st-grey,#5E5850)]">
                Saves exercises, Stop-9 precautions, voice-call times, and WhatsApp cadence to Sahara.
              </p>
            </div>
            <button
              type="button"
              disabled={activating}
              onClick={() => void handleActivate()}
              data-testid="activate-care-plan-btn"
              className={cn(
                "inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--st-terracotta-deep,#B34120)] px-7 text-[15px] font-semibold text-white transition-colors hover:bg-[#93361A] disabled:opacity-50",
                FOCUS,
              )}
            >
              {activating ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <CheckCircle2 className="size-5" aria-hidden />}
              {activating ? "Activating…" : "Activate care plan & schedule"}
            </button>
          </section>

          {activatedBanner ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[var(--st-sage,#2E7D5B)] bg-[var(--st-sage-soft,#E7F4EE)] px-5 py-4 text-[15px] font-medium text-[var(--st-sage,#2E7D5B)]"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="size-5 shrink-0" aria-hidden />
                Care plan &amp; schedule activated for Papa ji! Calls and WhatsApp cadence are now live on the dashboard
                and Family WhatsApp hub.
              </span>
              <div className="flex flex-wrap gap-3">
                <Link href={dashboardHref} className="font-semibold underline">
                  View Dashboard
                </Link>
                <Link href={whatsappHref} className="font-semibold underline">
                  Open WhatsApp Hub
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
