"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  Mic,
  Phone,
  RefreshCw,
  SendHorizontal,
  ShieldCheck,
} from "lucide-react";
import { MessageFilters, type MessageFilter } from "@/components/family/message-filters";
import { PageTitle } from "@/components/page-title";
import { DataScreenShell, DataScreenSkeleton } from "@/components/data-screen-shell";
import { PageTransition, PressSpring, Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { useAppState } from "@/lib/client/use-app-state";
import { resolveDataScreenPhase } from "@/lib/data-screen-state";
import { useForcedDataState } from "@/lib/client/use-forced-data-state";
import { cn } from "@/lib/utils";
import type { WhatsAppMessage } from "@/lib/types";
import { WaBubble } from "./wa-bubble";
import {
  MASKED_WHATSAPP,
  QUICK_REPLIES,
  SEED_THREAD,
  type ThreadMessage,
} from "./seed-messages";

function messagePassFilter(m: ThreadMessage, filter: MessageFilter): boolean {
  if (filter === "all") return true;
  if (filter === "reply") return !m.inbound;
  return m.kind === filter;
}

function mapLiveMessage(m: WhatsAppMessage): ThreadMessage {
  const created = new Date(m.createdAt);
  const dayKey = m.createdAt.slice(0, 10);
  const inbound = m.direction !== "inbound";
  let kind: ThreadMessage["kind"] = "update";
  if (m.kind === "alert") kind = "safety";
  else if (!inbound) kind = "reply";

  return {
    id: m.id,
    dayKey,
    dayLabel: created.toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" }),
    time: created.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }),
    kind,
    inbound,
    text: m.body,
    status: m.status === "failed" ? "failed" : undefined,
  };
}

function groupByDay(messages: ThreadMessage[]) {
  const groups: { dayKey: string; label: string; items: ThreadMessage[] }[] = [];
  for (const m of messages) {
    const last = groups.at(-1);
    if (!last || last.dayKey !== m.dayKey) {
      groups.push({ dayKey: m.dayKey, label: m.dayLabel, items: [m] });
    } else {
      last.items.push(m);
    }
  }
  return groups;
}

export function FamilyWhatsAppInbox() {
  return (
    <Suspense fallback={<DataScreenSkeleton variant="whatsapp" />}>
      <FamilyWhatsAppInboxBody />
    </Suspense>
  );
}

function FamilyWhatsAppInboxBody() {
  const forced = useForcedDataState();
  const { data, loading, error, refresh } = useAppState({ pollMs: 15000 });
  const [filter, setFilter] = useState<MessageFilter>("all");
  const [draft, setDraft] = useState("");
  const [localMessages, setLocalMessages] = useState<ThreadMessage[]>(() => [...SEED_THREAD]);
  const [deliveryNote, setDeliveryNote] = useState<string | null>(null);
  const [showResendPending, setShowResendPending] = useState(false);
  const [dictating, setDictating] = useState(false);
  const pendingAnimate = useRef(new Set<string>());
  const draftRestored = useRef(false);
  const chatRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef(localMessages.length);
  const liveRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (draftRestored.current || typeof sessionStorage === "undefined") return;
    const saved = sessionStorage.getItem("sahara-family-wa-draft");
    if (saved) setDraft(saved);
    draftRestored.current = true;
  }, []);

  useEffect(() => {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.setItem("sahara-family-wa-draft", draft);
  }, [draft]);

  const phase = resolveDataScreenPhase(forced, {
    loading,
    error: error ?? null,
    isEmpty: false,
  });

  useEffect(() => {
    if (!data?.messages?.length) return;
    const mapped = [...data.messages]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((m) => mapLiveMessage(m));
    setLocalMessages(mapped);
      pendingAnimate.current.clear();
  }, [data?.messages]);

  const filtered = useMemo(
    () => localMessages.filter((m) => messagePassFilter(m, filter)),
    [localMessages, filter],
  );
  const grouped = useMemo(() => groupByDay(filtered), [filtered]);

  const counts = useMemo(() => {
    const all = localMessages.length;
    const updates = localMessages.filter((m) => m.kind === "update").length;
    const safety = localMessages.filter((m) => m.kind === "safety").length;
    const replies = localMessages.filter((m) => !m.inbound).length;
    return { all, updates, safety, replies };
  }, [localMessages]);

  const failedOutbound = localMessages.filter((m) => !m.inbound && m.status === "failed");
  const lastInbound = [...localMessages].reverse().find((m) => m.inbound);

  useEffect(() => {
    if (localMessages.length <= prevCount.current) {
      prevCount.current = localMessages.length;
      return;
    }
    const chat = chatRef.current;
    if (chat) chat.scrollTop = chat.scrollHeight;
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
      const msg: ThreadMessage = {
        id,
        dayKey: "sun",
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
        setLocalMessages((prev) =>
          prev.map((m) => (m.id === id ? { ...m, status: "sent", time: "Today · now" } : m)),
        );
      }, 600);
    },
    [announce],
  );

  const retryFailed = useCallback(
    (id: string) => {
      setLocalMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: "pending" as const } : m)),
      );
      announce("Retrying delivery");
      window.setTimeout(() => {
        setLocalMessages((prev) =>
          prev.map((m) =>
            m.id === id ? { ...m, status: "sent" as const, time: "Today · resent" } : m,
          ),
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

  if (phase === "loading" && !data && loading) {
    return (
      <DataScreenShell phase="loading" variant="whatsapp" onRetry={() => void refresh()}>
        {null}
      </DataScreenShell>
    );
  }

  if (phase === "error") {
    return (
      <DataScreenShell phase="error" variant="whatsapp" onRetry={() => void refresh()}>
        {null}
      </DataScreenShell>
    );
  }

  const filterTabs = [
    { id: "all" as const, label: "All", count: counts.all },
    { id: "update" as const, label: "Updates", count: counts.updates },
    { id: "safety" as const, label: "Safety", count: counts.safety },
    { id: "reply" as const, label: "Replies", count: counts.replies },
  ];

  return (
    <PageTransition className="min-w-0 space-y-6">
      <div className="min-w-0">
        <PageTitle
          en="Papa ji's updates"
          hi="पापा जी के अपडेट"
          className="font-display mb-2 text-h3 font-semibold tracking-tight text-ink"
        />
        <p className="max-w-2xl text-body text-ink-2">
          Every morning call ends with a short update on WhatsApp. Safety pauses arrive separately,
          with room for your reply.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href="/app/video-call"
            className="inline-flex min-h-11 items-center gap-2 rounded-btn bg-terracotta px-5 text-body font-bold text-sheet hover:bg-terracotta-dark"
          >
            <Mic className="size-5 shrink-0" aria-hidden />
            Start Papa ji&apos;s session
          </Link>
          <Link
            href="/family"
            className="inline-flex min-h-11 items-center gap-1.5 text-body font-semibold text-ink-2 hover:text-ink"
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            Family overview
          </Link>
        </div>
      </div>

      <div
        ref={liveRegionRef}
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      />

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] xl:gap-8">
        <Reveal className="min-w-0">
          <article
            className="flex min-w-0 flex-col overflow-hidden rounded-card border border-rule bg-sheet shadow-warm"
            aria-label="WhatsApp thread with Sahara"
          >
            <div className="flex min-h-14 items-center gap-3 bg-wa-header px-4 py-3 sm:px-5">
              <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-white/20">
                <Image src="/icon.svg" alt="" width={24} height={24} unoptimized />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-bold leading-tight text-white">
                  Sahara · Papa ji&apos;s updates
                </p>
                <p className="truncate text-caption text-white/80">WhatsApp · {MASKED_WHATSAPP}</p>
              </div>
            </div>

            {failedOutbound.length > 0 ? (
              <InputFailureBanner onRetry={() => retryFailed(failedOutbound[0]!.id)} />
            ) : null}

            <div
              ref={chatRef}
              className="max-h-[min(62vh,640px)] min-h-[320px] min-w-0 space-y-2 overflow-y-auto overflow-x-hidden bg-wa-chat p-3 sm:p-4"
              tabIndex={0}
              aria-label="Message history"
            >
              {grouped.length === 0 ? (
                <p className="py-12 text-center text-body text-ink-3">
                  No messages in this filter yet. Try another tab or send a quick reply below.
                </p>
              ) : null}
              {grouped.map((g) => (
                <DayGroup key={g.dayKey} dayLabel={g.label} items={g.items} pendingAnimate={pendingAnimate} />
              ))}
              <div ref={endRef} />
            </div>

            <Composer
              draft={draft}
              dictating={dictating}
              onDraftChange={setDraft}
              onQuickReply={addOutbound}
              onSend={() => addOutbound(draft)}
              onDictate={startDictate}
            />
          </article>
        </Reveal>

        <aside id="wa-filter-panel" className="min-w-0 space-y-4" aria-labelledby="wa-sidebar-heading">
          <h2 id="wa-sidebar-heading" className="sr-only">
            Filters and delivery
          </h2>

          <StaggerList className="flex min-w-0 flex-col gap-4">
            <StaggerItem>
              <section className="rounded-card border border-rule bg-sheet p-4 shadow-[0_1px_0_rgb(28_24_19/0.04)] sm:p-5">
                <MessageFilters value={filter} onChange={setFilter} tabs={filterTabs} />
              </section>
            </StaggerItem>

            <StaggerItem>
              <section className="rounded-card border border-rule bg-sheet p-4 shadow-[0_1px_0_rgb(28_24_19/0.04)] sm:p-5">
                <div className="mb-3 flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-tile bg-neem-50 text-neem-700">
                    <ShieldCheck className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-title font-semibold tracking-tight text-ink">
                      Delivery status
                    </h3>
                    <p className="mt-1 text-caption text-ink-3">
                      Rohit Prasad · Bengaluru
                    </p>
                  </div>
                </div>
                <p className="text-body text-ink-2">
                  Delivered to Rohit on WhatsApp{" "}
                  <span className="font-mono text-ink">{MASKED_WHATSAPP}</span>
                </p>
                {deliveryNote ? (
                  <p className="mt-3 rounded-tile border border-neem/25 bg-neem-50 px-3 py-2 text-caption text-neem-700">
                    {deliveryNote}
                  </p>
                ) : null}
                <PressSpring
                  type="button"
                  onClick={() => void refresh()}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-btn border border-rule bg-paper px-4 text-caption font-semibold text-ink-2 hover:bg-paper-2 focus-visible:shadow-focus"
                >
                  <RefreshCw className="size-4" aria-hidden />
                  Refresh status
                </PressSpring>
              </section>
            </StaggerItem>

            <StaggerItem>
              <section className="rounded-card border border-rule bg-sheet p-4 shadow-[0_1px_0_rgb(28_24_19/0.04)] sm:p-5">
                <h3 className="font-display text-title font-semibold tracking-tight text-ink">
                  If WhatsApp doesn&apos;t deliver
                </h3>
                <p className="mt-2 text-body text-ink-2">
                  Sahara can fall back to a short SMS or morning call summary so you still know Papa
                  ji moved safely.
                </p>
                <div className="mt-3 flex items-center gap-2 rounded-tile border border-rule bg-paper-2/80 px-3 py-2 text-caption text-ink-2">
                  <Phone className="size-4 shrink-0 text-terracotta" aria-hidden />
                  Backup SMS and call digest stay on the same masked number.
                </div>
                <p className="mt-3 flex items-start gap-2 rounded-tile bg-laal-50 px-3 py-2 text-caption text-laal-dark">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  WhatsApp couldn&apos;t deliver once today. We&apos;ll try again in about 2 minutes
                  unless you re-send.
                </p>
                <PressSpring
                  type="button"
                  disabled={!lastInbound || showResendPending}
                  onClick={resendLast}
                  className={cn(
                    "mt-4 flex min-h-11 w-full items-center justify-center rounded-btn bg-terracotta px-4 text-body font-semibold text-white",
                    "hover:bg-terracotta-dark focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-50",
                  )}
                >
                  {showResendPending ? "Queuing…" : "Re-send last update"}
                </PressSpring>
              </section>
            </StaggerItem>
          </StaggerList>
        </aside>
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
  items: ThreadMessage[];
  pendingAnimate: MutableRefObject<Set<string>>;
}) {
  return (
    <div className="space-y-2">
      <p className="sticky top-0 z-10 mx-auto my-2 w-fit max-w-full rounded-tile bg-sheet/95 px-3 py-1 text-center text-caption font-medium text-ink-3 shadow-sm">
        {dayLabel}
      </p>
      {items.map((m) => {
        const animateEnter = pendingAnimate.current.has(m.id);
        if (animateEnter) pendingAnimate.current.delete(m.id);
        return <WaBubble key={m.id} message={m} animateEnter={animateEnter} />;
      })}
    </div>
  );
}

function InputFailureBanner({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-laal-50 px-3 py-2 sm:px-4"
      role="alert"
    >
      <p className="min-w-0 flex-1 text-caption font-medium text-laal-dark">
        WhatsApp couldn&apos;t deliver your last reply. It stays saved here until delivery works.
      </p>
      <PressSpring
        type="button"
        onClick={onRetry}
        className="min-h-11 shrink-0 rounded-btn border border-laal/30 bg-sheet px-4 text-caption font-semibold text-laal-dark hover:bg-white focus-visible:shadow-focus"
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
    <footer className="border-t border-rule bg-sheet p-3 sm:p-4">
      <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Quick replies">
        {QUICK_REPLIES.map((chip) => (
          <PressSpring
            key={chip}
            type="button"
            onClick={() => onQuickReply(chip)}
            className="min-h-11 max-w-full rounded-pill border border-rule bg-paper-2 px-3 text-left text-caption font-medium text-ink-2 hover:border-terracotta/35 hover:text-terracotta focus-visible:shadow-focus"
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
            className="min-h-14 w-full min-w-0 resize-y rounded-btn border border-rule bg-paper px-3 py-2.5 text-body text-ink placeholder:text-ink-3 focus:border-terracotta focus:outline-none focus:shadow-focus"
          />
        </label>
        <div className="flex shrink-0 gap-2">
          <PressSpring
            type="button"
            aria-pressed={dictating}
            onClick={onDictate}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-btn border border-rule bg-paper-2 text-ink-2 hover:bg-paper focus-visible:shadow-focus"
            aria-label={dictating ? "Listening" : "Dictate reply"}
          >
            <Mic className={cn("size-5", dictating && "text-terracotta")} aria-hidden />
          </PressSpring>
          <PressSpring
            type="button"
            onClick={onSend}
            disabled={!draft.trim()}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-btn bg-terracotta px-5 text-body font-semibold text-white hover:bg-terracotta-dark focus-visible:shadow-focus disabled:opacity-50 sm:min-w-[7.5rem] sm:flex-none"
          >
            <SendHorizontal className="size-5" aria-hidden />
            Send
          </PressSpring>
        </div>
      </div>
    </footer>
  );
}