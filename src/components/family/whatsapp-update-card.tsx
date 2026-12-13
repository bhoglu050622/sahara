"use client";

import { CheckCheck, MessageCircle, ShieldAlert } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ThreadMessage } from "@/components/pages/family-whatsapp/seed-messages";
import { cn } from "@/lib/utils";
import { ST } from "./whatsapp-care-panel";

/** A thread message plus the session outcome it reports on, when known. */
export type UpdateMessage = ThreadMessage & { painNoted?: boolean };

function Tag({ tone, children }: { tone: "sage" | "crimson" | "terracotta"; children: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium leading-[18px]",
        tone === "sage" && "border border-[var(--st-sage,#2E7D5B)] bg-[var(--st-card,#FFFFFF)] text-[var(--st-sage,#2E7D5B)]",
        tone === "crimson" && "bg-[var(--st-crimson-soft,#FDECEC)] text-[var(--st-crimson,#C62828)]",
        tone === "terracotta" && "border border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]",
      )}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          tone === "sage" && "bg-[var(--st-sage,#2E7D5B)]",
          tone === "crimson" && "bg-[var(--st-crimson,#C62828)]",
          tone === "terracotta" && "bg-[var(--st-terracotta,#D95D39)]",
        )}
        aria-hidden
      />
      {children}
    </span>
  );
}

function Enter({ animate, children }: { animate?: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  if (!animate || reduced) return <>{children}</>;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Sahara → Rohit summary or safety card (Stitch "card-outlined"). */
export function WhatsAppUpdateCard({ message, dayLabel }: { message: UpdateMessage; dayLabel: string }) {
  const safety = message.kind === "safety";
  return (
    <article
      className="flex min-w-0 flex-col gap-4 rounded-[24px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] p-4 sm:p-6"
      data-testid={safety ? "wa-safety-card" : "wa-summary-card"}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full",
              safety
                ? "bg-[var(--st-crimson-soft,#FDECEC)] text-[var(--st-crimson,#C62828)]"
                : "bg-[var(--st-sage,#2E7D5B)] text-white",
            )}
          >
            {safety ? <ShieldAlert className="size-[18px]" aria-hidden /> : <MessageCircle className="size-[18px]" aria-hidden />}
          </span>
          <span className="text-[17px] font-semibold leading-6 text-[var(--st-ink,#1A1917)]">
            {safety ? "Sahara Safety Alert" : "Sahara Care Update"}
          </span>
          <span className="text-[14px] font-medium leading-5 tabular-nums text-[var(--st-grey,#5E5850)]" style={{ fontFamily: ST.mono }}>
            {dayLabel} · {message.time}
          </span>
        </div>
        {safety ? (
          <Tag tone="crimson">Stopped Early · Pain Check</Tag>
        ) : message.painNoted ? (
          <Tag tone="terracotta">Completed · Some discomfort</Tag>
        ) : (
          <Tag tone="sage">Completed · Zero Pain</Tag>
        )}
      </header>

      <div className="rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-3.5 sm:p-4">
        <p className="text-pretty whitespace-pre-line text-[16px] leading-7 text-[var(--st-ink,#1A1917)] sm:text-[18px]">
          {message.text}
        </p>
        {message.devanagari ? (
          <p className="mt-2 text-[15px] leading-6 text-[var(--st-grey,#5E5850)]" lang="hi">
            {message.devanagari}
          </p>
        ) : null}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 text-[var(--st-grey,#5E5850)]">
        <span className="text-[13px] font-medium leading-[18px]">
          {safety ? "Dr. Neha Mehta notified in Week 3 log" : "Delivered to Rohit Prasad · Bengaluru"}
        </span>
        <CheckCheck className="size-[18px] text-[var(--st-sage,#2E7D5B)]" aria-label="Delivered" />
      </footer>
    </article>
  );
}

/** Rohit's own reply, shown as a compact right-aligned WhatsApp bubble between cards. */
export function WhatsAppReplyBubble({ message, animate }: { message: ThreadMessage; animate?: boolean }) {
  const failed = message.status === "failed";
  const pending = message.status === "pending";
  return (
    <Enter animate={animate}>
      <div className="flex justify-end">
        <div
          className={cn(
            "max-w-[88%] rounded-[16px] rounded-tr-[6px] border bg-[var(--st-sage-soft,#E7F4EE)] px-4 py-3",
            failed ? "border-[var(--st-crimson,#C62828)]" : "border-[var(--st-sand,#E6DDD2)]",
          )}
          data-testid="wa-reply-bubble"
        >
          <p className="text-[13px] font-medium leading-[18px] text-[var(--st-grey,#5E5850)]">You · Rohit</p>
          <p className="mt-0.5 text-[16px] leading-6 text-[var(--st-ink,#1A1917)]">{message.text}</p>
          <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
            {failed ? (
              <span className="text-[12px] font-semibold text-[var(--st-crimson,#C62828)]">Not delivered</span>
            ) : pending ? (
              <span className="text-[12px] text-[var(--st-grey,#5E5850)]">Sending…</span>
            ) : null}
            <span className="text-[12px] tabular-nums text-[var(--st-grey,#5E5850)]" style={{ fontFamily: ST.mono }}>
              {message.time}
            </span>
            {!failed ? <CheckCheck className="size-3.5 text-[var(--st-sage,#2E7D5B)]" aria-label="Read" /> : null}
          </div>
        </div>
      </div>
    </Enter>
  );
}
