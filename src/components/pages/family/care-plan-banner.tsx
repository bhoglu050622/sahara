"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, FileText, MessageCircle, Sparkles } from "lucide-react";
import { formatTime12hIST } from "@/v4/reports/types";
import type { Elder } from "@/lib/types";

export function CarePlanBanner({ elder }: { elder: Elder }) {
  const plan = elder.carePlan;
  const wa = elder.whatsappSchedule ?? plan?.whatsappSchedule;
  const enabledCalls = plan?.callSchedule.filter((s) => s.enabled) ?? [];

  return (
    <section
      aria-labelledby="parent-report-cta-heading"
      className="rounded-[24px] border border-[var(--st-terracotta,#D95D39)]/35 bg-[var(--st-card,#FFFFFF)] p-5 shadow-[0_12px_32px_-8px_rgba(26,25,23,0.06)] sm:p-6"
      data-testid="dashboard-parent-report-banner"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--st-terracotta-soft,#FFEDE8)] px-3 py-1 text-[12px] font-semibold text-[var(--st-terracotta-deep,#B34120)]">
              <Sparkles className="size-3.5" aria-hidden />
              {plan ? "Active Care Plan & Schedule" : "Gemini 2.5 Flash Care Plan"}
            </span>
            {plan ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--st-sage-soft,#E7F4EE)] px-3 py-1 text-[12px] font-semibold text-[var(--st-sage,#2E7D5B)]">
                <CheckCircle2 className="size-3.5" aria-hidden />
                {plan.exercises.length} guided exercises active
              </span>
            ) : null}
          </div>

          <h2
            id="parent-report-cta-heading"
            className="text-[22px] font-semibold leading-7 text-[var(--st-ink,#1A1917)] sm:text-[26px] sm:leading-8"
            style={{ fontFamily: "var(--st-font-serif,'Playfair Display'),Georgia,serif" }}
          >
            {plan ? plan.reportTitle : "Add your parent's report"}
          </h2>

          <p className="max-w-2xl text-[15px] leading-6 text-[var(--st-grey,#5E5850)]">
            {plan
              ? plan.patientSummary
              : "Upload Dr. Neha Mehta's discharge or physiotherapy report (PDF, JPG, PNG, or notes) to extract safe exercises, Stop-9 guardrails, daily voice calls, and WhatsApp digests."}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[13.5px] text-[var(--st-ink,#1A1917)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CalendarClock className="size-4 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />
              Calls:{" "}
              <strong>
                {enabledCalls.length > 0
                  ? enabledCalls.map((s) => `${s.label} ${formatTime12hIST(s.time)}`).join(" · ")
                  : `Morning ${formatTime12hIST(elder.callTime || "08:00")}`}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MessageCircle className="size-4 text-[var(--st-sage,#2E7D5B)]" aria-hidden />
              WhatsApp:{" "}
              <strong>
                {wa?.postSessionUpdate !== false ? "Daily post-session" : "Daily paused"}
                {wa?.weeklySummaryEnabled !== false
                  ? ` + ${wa?.weeklySummaryDay ?? "Sunday"} ${formatTime12hIST(wa?.weeklySummaryTime ?? "19:00")} AI Weekly Summary`
                  : ""}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-3">
          <Link
            href="/family/reports"
            data-testid="dashboard-add-report-link"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--st-terracotta-deep,#B34120)] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#93361A]"
          >
            <FileText className="size-4 shrink-0" aria-hidden />
            {plan ? "Update parent's report" : "Add your parent's report"}
            <ArrowRight className="size-4 shrink-0" aria-hidden />
          </Link>
          <Link
            href="/family/whatsapp"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-5 text-[14px] font-semibold text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-stone,#F2ECE3)]"
          >
            <MessageCircle className="size-4 text-[var(--st-sage,#2E7D5B)]" aria-hidden />
            AI Weekly WhatsApp
          </Link>
        </div>
      </div>
    </section>
  );
}
