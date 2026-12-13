"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { AlertCircle, ArrowLeft, Mic, Phone, RefreshCw, SendHorizontal, ShieldCheck } from "lucide-react";
import { MessageFilters, type MessageFilter } from "@/components/family/message-filters";
import { DataScreenShell, DataScreenSkeleton } from "@/components/data-screen-shell";
import { PageTransition, PressSpring, Reveal } from "@/components/ui/motion-primitives";
import { useAppState } from "@/lib/client/use-app-state";
import { resolveDataScreenPhase } from "@/lib/data-screen-state";
import { useForcedDataState } from "@/lib/client/use-forced-data-state";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { SessionRecord, WhatsAppMessage } from "@/lib/types";
import {
  MASKED_WHATSAPP,
  QUICK_REPLIES,
  SEED_THREAD,
  type ThreadMessage,
} from "@/components/pages/family-whatsapp/seed-messages";
import { WhatsAppUpdateCard, WhatsAppReplyBubble, type UpdateMessage } from "./whatsapp-update-card";
import { ST, WhatsAppCarePanel, deriveLanguages, deriveRhythm, describeNextCall } from "./whatsapp-care-panel";
import { WhatsAppWeeklyDigest } from "./whatsapp-weekly-digest";

const card = "rounded-[24px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)]";
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-terracotta,#D95D39)] focus-visible:ring-offset-2";

function messagePassFilter(m: ThreadMessage, filter: MessageFilter): boolean {
  if (filter === "all") return true;
  if (filter === "reply") return !m.inbound;
  return m.kind === filter;
}

function istDayLabel(key: string, today: string): string {
  if (key === today) return "Today";
  if (key === shiftDateKey(today, -1)) return "Yesterday";
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });
}

function mapLiveMessage(m: WhatsAppMessage, sessions: Map<string, SessionRecord>, today: string): UpdateMessage {
  const created = new Date(m.createdAt);
  const dayKey = dateKey(created);
  // "inbound" in the thread means "from Sahara to Rohit" (outbound from the server's point of view).
  const inbound = m.direction !== "inbound";
  let kind: ThreadMessage["kind"] = "update";
  if (m.kind === "alert") kind = "safety";
  else if (!inbound) kind = "reply";
  const session = m.sessionId ? sessions.get(m.sessionId) : undefined;
  return {
    id: m.id,
    dayKey,
    dayLabel: istDayLabel(dayKey, today),
    time: created
      .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })
      .toUpperCase(),
    kind,
    inbound,
    text: m.body,
    status: m.status === "failed" ? "failed" : undefined,
    painNoted: session ? session.painAfter === "medium" || session.painAfter === "high" : undefined,
  };
}

/** Seed times read "Mon 7:28"; the day already sits beside them, so show "7:28 AM". */
function displayTime(time: string): string {
  const match = /^[A-Za-z]+\s+(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const h = Number(match[1]);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12}:${match[2]} ${suffix}`;
}

function groupByDay(messages: UpdateMessage[]) {
  const groups: { dayKey: string; label: string; items: UpdateMessage[] }[] = [];
  for (const m of messages) {
    const last = groups.at(-1);
    if (!last || last.dayKey !== m.dayKey) groups.push({ dayKey: m.dayKey, label: m.dayLabel, items: [m] });
    else last.items.push(m);
  }
  return groups;
}

export function FamilyWhatsAppUpdates() {
  return (
    <Suspense fallback={<DataScreenSkeleton variant="whatsapp" />}>
      <FamilyWhatsAppUpdatesBody />
    </Suspense>
  );
}

function FamilyWhatsAppUpdatesBody() {
  const forced = useForcedDataState();
  const { data, loading, error, refresh } = useAppState({ pollMs: 15000 });
  const [filter, setFilter] = useState<MessageFilter>("all");
  const [draft, setDraft] = useState("");
  const [localMessages, setLocalMessages] = useState<UpdateMessage[]>(() => [...SEED_THREAD]);
  const [deliveryNote, setDeliveryNote] = useState<string | null>(null);
  const [showResendPending, setShowResendPending] = useState(false);
  const [dictating, setDictating] = useState(false);
  const pendingAnimate = useRef(new Set<string>());
  const draftRestored = useRef(false);
  const chatRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef(localMessages.length);
  const liveRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (draftRestored.current || typeof sessionStorage === "undefined") return;
    const saved = sessionStorage.getItem("sahara-family-wa-draft");
    // Restore a draft saved earlier this browser session.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setDraft(saved);
    draftRestored.current = true;
  }, []);

  useEffect(() => {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.setItem("sahara-family-wa-draft", draft);
  }, [draft]);

  const phase = resolveDataScreenPhase(forced, { loading, error: error ?? null, isEmpty: false });

  useEffect(() => {
    if (!data?.messages?.length) return;
    const today = dateKey();
    const sessions = new Map((data.sessions ?? []).map((s) => [s.id, s]));
    const mapped = [...data.messages]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((m) => mapLiveMessage(m, sessions, today));
    // Live messages from /api/state replace the preview thread.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocalMessages(mapped);
    pendingAnimate.current.clear();
  }, [data?.messages, data?.sessions]);

  const filtered = useMemo(() => localMessages.filter((m) => messagePassFilter(m, filter)), [localMessages, filter]);
  const grouped = useMemo(() => groupByDay(filtered), [filtered]);

  const counts = useMemo(
    () => ({
      all: localMessages.length,
      updates: localMessages.filter((m) => m.kind === "update").length,
      safety: localMessages.filter((m) => m.kind === "safety").length,
      replies: localMessages.filter((m) => !m.inbound).length,
    }),
    [localMessages],
  );

  const rhythm = useMemo(() => deriveRhythm(data?.sessions), [data?.sessions]);
  const languages = useMemo(() => deriveLanguages(data?.elder), [data?.elder]);
  const nextCall = describeNextCall(data?.elder?.callTime);

  const failedOutbound = localMessages.filter((m) => !m.inbound && m.status === "failed");
  const lastInbound = [...localMessages].reverse().find((m) => m.inbound);

  useEffect(() => {
    if (localMessages.length > prevCount.current) {
      const chat = chatRef.current;
      // Newest day sits at the top of the stream.
      if (chat) chat.scrollTop = 0;
    }
    prevCount.current = localMessages.length;
  }, [localMessages.length]);

  const announce = useCallback((text: string) => {
    if (liveRegionRef.current) liveRegionRef.current.textContent = text;
  }, []);

  const addOutbound = useCallback(
    (body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      const id = `local-${Date.now()}`;
      const today = dateKey();
      const msg: UpdateMessage = {
        id,
        dayKey: localMessages.at(-1)?.dayLabel === "Today" ? localMessages.at(-1)!.dayKey : today,
        dayLabel: "Today",
        time: "Just now",
        kind: "reply",
        inbound: false,
        text: trimmed,
        status: "pending",
      };
      pendingAnimate.current.add(id);
      setLocalMessages((prev) => [...prev, msg]);
      setDraft("");
      announce(`Message added to thread: ${trimmed}`);
      window.setTimeout(() => {
        setLocalMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: "sent", time: "Today · now" } : m)));
      }, 600);
    },
    [announce, localMessages],
  );

  const retryFailed = useCallback(
    (id: string) => {
      setLocalMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: "pending" as const } : m)));
      announce("Retrying delivery");
      window.setTimeout(() => {
        setLocalMessages((prev) =>
          prev.map((m) => (m.id === id ? { ...m, status: "sent" as const, time: "Today · resent" } : m)),
        );
        announce("Update delivered");
      }, 800);
    },
    [announce],
  );

  const resendLast = useCallback(() => {
    if (!lastInbound) return;
    setShowResendPending(true);
    announce("Re-sending last Sahara update");
    window.setTimeout(() => {
      setShowResendPending(false);
      setDeliveryNote("Last update queued again for WhatsApp and SMS backup.");
      announce("Last update queued again");
    }, 1200);
  }, [announce, lastInbound]);

  const startDictate = () => {
    setDictating(true);
    window.setTimeout(() => {
      setDraft((d) => (d ? d : QUICK_REPLIES[0]));
      setDictating(false);
      announce("Voice draft ready to edit");
    }, 900);
  };

  if ((phase === "loading" && (forced === "loading" || (!data && loading))) || phase === "error" || phase === "empty") {
    return (
      <DataScreenShell phase={phase} variant="whatsapp" onRetry={() => void refresh()}>
        {null}
      </DataScreenShell>
    );
  }

  const elder = data?.elder;
  const elderLine = `${elder?.salutation || "Papa ji"} (${elder?.name || "Shyam Sundar Prasad"}, ${elder?.age ?? 72} · ${elder?.city || "Indore"})`;
  const familyName = elder?.familyName || "Rohit Prasad";

  const filterTabs = [
    { id: "all" as const, label: "All", count: counts.all },
    { id: "update" as const, label: "Updates", count: counts.updates },
    { id: "safety" as const, label: "Safety", count: counts.safety },
    { id: "reply" as const, label: "Replies", count: counts.replies },
  ];

  return (
    <PageTransition className="min-w-0 space-y-6 text-[var(--st-ink,#1A1917)] sm:space-y-8">
      <div style={{ fontFamily: ST.sans }} className="min-w-0 space-y-6 sm:space-y-8">
        <section className={cn(card, "flex flex-col justify-between gap-4 p-5 sm:p-7 md:flex-row md:items-center")}>
          <div className="flex min-w-0 flex-col gap-2">
            <h1
              className="text-[28px] font-semibold leading-9 tracking-[-0.2px] sm:text-[36px] sm:leading-[44px] sm:tracking-[-0.25px]"
              style={{ fontFamily: ST.serif }}
            >
              {familyName}&apos;s Family Updates
            </h1>
            <p className="text-[15px] leading-6 text-[var(--st-grey,#5E5850)]">
              Monitoring <strong className="font-semibold text-[var(--st-ink,#1A1917)]">{elderLine}</strong>
              <span className="hidden sm:inline"> · </span>
              <span className="block sm:inline">
                Plan: <strong className="font-semibold text-[var(--st-ink,#1A1917)]">Dr. Neha Mehta, MPT Ortho (Week 3)</strong>
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href="/app/video-call"
                className={cn(
                  "inline-flex min-h-14 items-center gap-2 rounded-full bg-[var(--st-terracotta-deep,#B34120)] px-6 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#93361A]",
                  focus,
                )}
              >
                <Mic className="size-5 shrink-0" aria-hidden />
                Start Papa ji&apos;s session
              </Link>
              <Link
                href="/family"
                className={cn(
                  "inline-flex min-h-12 items-center gap-1.5 rounded-full text-[15px] font-semibold text-[var(--st-terracotta-deep,#B34120)] hover:underline",
                  focus,
                )}
              >
                <ArrowLeft className="size-4 shrink-0" aria-hidden />
                Family overview
              </Link>
            </div>
          </div>
          <span
            role="status"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[var(--st-sage,#2E7D5B)] bg-[var(--st-card,#FFFFFF)] px-4 py-2 text-[13px] font-medium leading-[18px] text-[var(--st-sage,#2E7D5B)] md:self-center"
          >
            <span className="size-2 rounded-full bg-[var(--st-sage,#2E7D5B)]" aria-hidden />
            WhatsApp Sync Active · Bengaluru
          </span>
        </section>

        <div ref={liveRegionRef} className="sr-only" role="status" aria-live="polite" aria-atomic="true" />

        <WhatsAppWeeklyDigest onSummaryQueued={() => void refresh()} />

        <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <Reveal className="flex min-w-0 flex-col gap-5 lg:col-span-7">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-[17px] font-semibold leading-6 sm:text-[20px] sm:leading-7">
                Daily WhatsApp Summaries from Sahara
              </h2>
              <span className="text-[13px] font-medium leading-[18px] text-[var(--st-grey,#5E5850)]">Sent after every call</span>
            </div>

            <MessageFilters value={filter} onChange={setFilter} tabs={filterTabs} />

            {failedOutbound.length > 0 ? <InputFailureBanner onRetry={() => retryFailed(failedOutbound[0]!.id)} /> : null}

            <div
              id="wa-filter-panel"
              ref={chatRef}
              className="flex max-h-[min(78vh,960px)] min-h-[320px] min-w-0 flex-col gap-4 overflow-y-auto overflow-x-hidden rounded-[24px] bg-[var(--st-stone,#F2ECE3)] p-3 sm:p-4"
              tabIndex={0}
              aria-label="Message history"
            >
              {grouped.length === 0 ? (
                <p className="py-12 text-center text-[15px] text-[var(--st-grey,#5E5850)]">
                  No messages in this filter yet. Try another tab or send a quick reply below.
                </p>
              ) : null}
              {[...grouped].reverse().map((g) => (
                <DayGroup key={g.dayKey} dayLabel={g.label} items={g.items} pendingAnimate={pendingAnimate} />
              ))}
            </div>

            <Composer
              draft={draft}
              dictating={dictating}
              onDraftChange={setDraft}
              onQuickReply={addOutbound}
              onSend={() => addOutbound(draft)}
              onDictate={startDictate}
            />
          </Reveal>

          <aside className="flex min-w-0 flex-col gap-6 lg:col-span-5" aria-labelledby="wa-sidebar-heading">
            <h2 id="wa-sidebar-heading" className="sr-only">
              Recovery rhythm, filters and delivery
            </h2>

            <WhatsAppCarePanel rhythm={rhythm} nextCall={nextCall} languages={languages} />

            <section className={cn(card, "p-5 sm:p-6")}>
              <div className="mb-3 flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--st-sage-soft,#E7F4EE)] text-[var(--st-sage,#2E7D5B)]">
                  <ShieldCheck className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[17px] font-semibold leading-6">Delivery status</h3>
                  <p className="mt-0.5 text-[13px] font-medium text-[var(--st-grey,#5E5850)]">Rohit Prasad · Bengaluru</p>
                </div>
              </div>
              <p className="text-[15px] leading-6 text-[var(--st-grey,#5E5850)]">
                Delivered to Rohit on WhatsApp{" "}
                <span className="text-[var(--st-ink,#1A1917)]" style={{ fontFamily: ST.mono }}>
                  {MASKED_WHATSAPP}
                </span>
              </p>
              {deliveryNote ? (
                <p className="mt-3 rounded-[12px] border border-[var(--st-sage,#2E7D5B)]/30 bg-[var(--st-sage-soft,#E7F4EE)] px-3 py-2 text-[13px] text-[var(--st-sage,#2E7D5B)]">
                  {deliveryNote}
                </p>
              ) : null}
              <PressSpring
                type="button"
                onClick={() => void refresh()}
                className={cn(
                  "mt-4 inline-flex min-h-12 items-center gap-2 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-5 text-[15px] font-semibold text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-stone,#F2ECE3)]",
                  focus,
                )}
              >
                <RefreshCw className="size-4" aria-hidden />
                Refresh status
              </PressSpring>
            </section>

            <section className={cn(card, "p-5 sm:p-6")}>
              <h3 className="text-[17px] font-semibold leading-6">If WhatsApp doesn&apos;t deliver</h3>
              <p className="mt-2 text-[15px] leading-6 text-[var(--st-grey,#5E5850)]">
                Sahara can fall back to a short SMS or morning call summary so you still know Papa ji moved safely.
              </p>
              <div className="mt-3 flex items-center gap-2 rounded-[12px] bg-[var(--st-stone,#F2ECE3)] px-3 py-2.5 text-[13px] text-[var(--st-grey,#5E5850)]">
                <Phone className="size-4 shrink-0 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />
                Backup SMS and call digest stay on the same masked number.
              </div>
              <p className="mt-3 flex items-start gap-2 rounded-[12px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-3 py-2.5 text-[13px] text-[var(--st-ink,#1A1917)]">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />
                WhatsApp couldn&apos;t deliver once today. We&apos;ll try again in about 2 minutes unless you re-send.
              </p>
              <PressSpring
                type="button"
                disabled={!lastInbound || showResendPending}
                onClick={resendLast}
                className={cn(
                  "mt-4 flex min-h-14 w-full items-center justify-center rounded-full bg-[var(--st-terracotta-deep,#B34120)] px-5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#93361A] disabled:cursor-not-allowed disabled:opacity-50",
                  focus,
                )}
              >
                {showResendPending ? "Queuing…" : "Re-send last update"}
              </PressSpring>
            </section>
          </aside>
        </div>
      </div>
    </PageTransition>
  );
}

function DayGroup({
  dayLabel,
  items,
  pendingAnimate,
}: {
  dayLabel: string;
  items: UpdateMessage[];
  pendingAnimate: MutableRefObject<Set<string>>;
}) {
  return (
    <section className="flex flex-col gap-3" aria-label={dayLabel}>
      <p className="mx-auto w-fit max-w-full rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] px-3.5 py-1 text-center text-[13px] font-medium text-[var(--st-grey,#5E5850)]">
        {dayLabel}
      </p>
      {items.map((m) => {
        if (!m.inbound) {
          const animate = pendingAnimate.current.has(m.id);
          if (animate) pendingAnimate.current.delete(m.id);
          return <WhatsAppReplyBubble key={m.id} message={{ ...m, time: displayTime(m.time) }} animate={animate} />;
        }
        return <WhatsAppUpdateCard key={m.id} message={{ ...m, time: displayTime(m.time) }} dayLabel={dayLabel} />;
      })}
    </section>
  );
}

function InputFailureBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] px-4 py-3"
      role="alert"
    >
      <p className="flex min-w-0 flex-1 items-start gap-2 text-[13px] font-medium text-[var(--st-ink,#1A1917)]">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-[var(--st-terracotta-deep,#B34120)]" aria-hidden />
        WhatsApp couldn&apos;t deliver your last reply. It stays saved here until delivery works.
      </p>
      <PressSpring
        type="button"
        onClick={onRetry}
        className={cn(
          "min-h-12 shrink-0 rounded-full border border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] px-5 text-[15px] font-semibold text-[var(--st-terracotta-deep,#B34120)] hover:bg-white",
          focus,
        )}
      >
        Retry
      </PressSpring>
    </div>
  );
}

function Composer({
  draft,
  dictating,
  onDraftChange,
  onQuickReply,
  onSend,
  onDictate,
}: {
  draft: string;
  dictating: boolean;
  onDraftChange: (value: string) => void;
  onQuickReply: (text: string) => void;
  onSend: () => void;
  onDictate: () => void;
}) {
  return (
    <footer className={cn(card, "p-4 sm:p-5")}>
      <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Quick replies">
        {QUICK_REPLIES.map((chip) => (
          <PressSpring
            key={chip}
            type="button"
            onClick={() => onQuickReply(chip)}
            className={cn(
              "min-h-12 max-w-full rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-4 text-left text-[13px] font-medium text-[var(--st-ink,#1A1917)] transition-colors duration-150 hover:border-[var(--st-terracotta,#D95D39)] hover:text-[var(--st-terracotta-deep,#B34120)]",
              focus,
            )}
          >
            {chip}
          </PressSpring>
        ))}
      </div>
      <div className="mt-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Reply to Sahara</span>
          <textarea
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            rows={2}
            placeholder="Type a reply to Sahara…"
            className="min-h-14 w-full min-w-0 resize-y rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-4 py-3 text-[15px] text-[var(--st-ink,#1A1917)] placeholder:text-[var(--st-grey,#5E5850)] focus:border-[var(--st-terracotta,#D95D39)] focus:outline-none focus:ring-2 focus:ring-[var(--st-terracotta,#D95D39)]/30"
          />
        </label>
        <div className="flex shrink-0 gap-2">
          <PressSpring
            type="button"
            aria-pressed={dictating}
            onClick={onDictate}
            className={cn(
              "inline-flex min-h-14 min-w-14 items-center justify-center rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] text-[var(--st-ink,#1A1917)] hover:bg-[var(--st-stone,#F2ECE3)]",
              focus,
            )}
            aria-label={dictating ? "Listening" : "Dictate reply"}
          >
            <Mic className={cn("size-5", dictating && "text-[var(--st-terracotta-deep,#B34120)]")} aria-hidden />
          </PressSpring>
          <PressSpring
            type="button"
            onClick={onSend}
            disabled={!draft.trim()}
            className={cn(
              "inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--st-terracotta-deep,#B34120)] px-6 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#93361A] disabled:opacity-50 sm:min-w-[7.5rem] sm:flex-none",
              focus,
            )}
          >
            <SendHorizontal className="size-5" aria-hidden />
            Send
          </PressSpring>
        </div>
      </div>
    </footer>
  );
}
