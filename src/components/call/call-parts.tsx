"use client";
import { isEnglishUi } from "@/lib/i18n";

import { useEffect, useState } from "react";
import { useDebug } from "@/lib/debug";
import Link from "next/link";
import { CalendarHeart, Home, MessageCircle, PhoneCall, TriangleAlert } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import { WhatsAppBubble } from "@/components/whatsapp-bubble";
import { keypadOptions, type Expect, type SpokenLine } from "@/lib/conversation/engine";
import { STATUS_META } from "@/lib/labels";
import { PAIN_LABEL, redFlagReason } from "@/lib/summary";
import { cn } from "@/lib/utils";
import type { Alert, SessionRecord, WhatsAppMessage } from "@/lib/types";

export interface QuickReply {
  label: string;
  hi: string;
  text: string;
  tone?: "danger" | "muted";
}

export const QUICK_REPLIES: Record<"yesno" | "pain" | "feedback" | "probe", QuickReply[]> = {
  yesno: [
    { label: "Haan ji", hi: "हाँ जी", text: "haan ji" },
    { label: "Abhi nahi", hi: "अभी नहीं", text: "abhi nahi", tone: "muted" },
    { label: "Nahi", hi: "नहीं", text: "nahi", tone: "muted" },
  ],
  pain: [
    { label: "Kam", hi: "कम", text: "kam" },
    { label: "Thoda", hi: "थोड़ा", text: "thoda" },
    { label: "Bahut", hi: "बहुत", text: "bahut" },
  ],
  feedback: [
    { label: "Theek hai", hi: "ठीक है", text: "theek hai" },
    { label: "Thoda dard", hi: "थोड़ा दर्द", text: "thoda dard hai" },
    { label: "Theek nahi laga", hi: "ठीक नहीं लगा", text: "theek nahi laga", tone: "muted" },
    { label: "Chakkar aa raha hai", hi: "चक्कर आ रहा है", text: "chakkar aa raha hai", tone: "danger" },
  ],
  probe: [
    { label: "Thoda", hi: "थोड़ा", text: "thoda" },
    { label: "Bahut", hi: "बहुत", text: "bahut" },
  ],
};

export function SilenceCountdown({ deadline }: { deadline: number }) {
  return <SilenceLine deadline={deadline} />;
}

/** 8 s silence drain (DESIGN-PLAN §6.5). */
export function SilenceLine({ deadline }: { deadline: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [deadline]);
  const total = 8000;
  const left = Math.max(0, deadline - now);
  const frac = Math.max(0, Math.min(1, left / total));
  const secs = Math.max(0, Math.ceil(left / 1000));
  const { pick } = useI18n();
  return (
    <div className="flex items-center gap-3 text-sm text-call-text-2">
      <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-call-line">
        <div className="h-full origin-left bg-neem-300 motion-safe:transition-transform" style={{ transform: `scaleX(${frac})`, width: "100%" }} />
      </div>
      <span className="tabular-nums font-mono text-xs" aria-label={`${secs} seconds`}>
        {secs} {pick("sec", "सेकंड")}
      </span>
    </div>
  );
}

export function ListeningBars({ active }: { active: boolean }) {
  return <MicLevelRing active={active} />;
}

export function MicLevelRing({ active, level = 0.6 }: { active: boolean; level?: number }) {
  const scale = active ? 0.55 + level * 0.45 : 0.35;
  return (
    <span
      className={cn(
        "inline-grid size-10 place-items-center rounded-full border-2 border-neem-300/80",
        active && "motion-safe:animate-pulse",
      )}
      aria-hidden
    >
      <span className="size-6 rounded-full bg-neem-300/30" style={{ transform: `scale(${scale})` }} />
    </span>
  );
}

export function RepCounter({
  value,
  total,
  word,
  unit,
}: {
  value: number;
  total: number;
  word?: string;
  unit?: "reps" | "seconds";
}) {
  const { pick } = useI18n();
  const unitLabel =
    unit === "seconds"
      ? pick("sec", "सेक")
      : pick("reps", "बार");
  return (
    <div className="text-right" aria-live="assertive" aria-label={`${value} of ${total}`}>
      <p className="flex items-end justify-end gap-0.5 leading-none">
        <span key={value} className="font-display text-[5.5rem] font-bold tabular-nums text-call-text motion-safe:animate-roll">
          {value}
        </span>
        <span className="mb-2 font-display text-h2 text-call-text-2">/{total}</span>
      </p>
      <p className="sr-only">{unitLabel}</p>
      {word && (
        <p className="mt-2 text-base text-call-text-2" lang="hi">
          {word}
        </p>
      )}
      <div className="mt-2 flex justify-end gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn("size-2 rounded-full", i < value ? "bg-neem-300" : "bg-call-line")}
            aria-hidden
          />
        ))}
      </div>
    </div>
  );
}

const CALL_KEYS = ["1", "2", "3", "9", "0"] as const;

/** Always-visible call keys: 1/2/3/9/0 with Devanagari hints. */
export function CallKeypad({
  expect,
  onKey,
  disabled,
}: {
  expect: Expect | null;
  onKey: (key: string) => void;
  disabled?: boolean;
}) {
  const options = expect ? keypadOptions(expect) : [];
  const { locale, pick } = useI18n();
  return (
    <div className="grid grid-cols-5 gap-1.5" role="group" aria-label={pick("Answer keypad", "जवाब कीपैड")}>
      {CALL_KEYS.map((k) => {
        const opt = options.find((o) => o.key === k);
        const label =
          k === "9"
            ? pick("Stop", "रुकिए")
            : k === "0"
              ? pick("Opt out", "बंद")
              : opt
                ? isEnglishUi(locale)
                  ? opt.label
                  : opt.hi
                : null;
        return (
          <button
            key={k}
            type="button"
            disabled={disabled}
            onClick={() => onKey(k)}
            className={cn(
              "flex min-h-16 flex-col items-center justify-center rounded-md text-xl font-semibold transition-colors disabled:opacity-40",
              k === "9"
                ? "bg-[#B42318] text-white hover:bg-[#912018]"
                : opt
                  ? "bg-neem-600 text-white hover:bg-neem-700"
                  : "bg-call-surface text-call-text hover:bg-call-line",
            )}
            data-testid={k === "9" ? "call-stop-key" : undefined}
          >
            {k}
            {label && <span className="text-[0.65rem] leading-tight font-medium opacity-90">{label}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function JudgeTurnRail({
  line,
  pick,
}: {
  line?: {
    text: string;
    nBest?: string[];
    intentBadge?: string;
    turnLatencyMs?: number;
    confidence?: number;
  };
  pick: (en: string, hi: string) => string;
}) {
  const debug = useDebug();
  const { t } = useI18n();
  if (!line) {
    return (
      <p className="text-sm text-muted-foreground">{pick("Your replies show here after you speak.", "बोलने के बाद जवाब यहाँ दिखेंगे।")}</p>
    );
  }
  if (!debug) {
    return (
      <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm" data-testid="judge-turn-rail">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("call.turnPlain")}</p>
        <p className="mt-1 text-ink">{line.text}</p>
      </div>
    );
  }
  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-sm" data-testid="judge-turn-rail">
      {line.nBest && line.nBest.length > 0 && (
        <RailRow
          label={pick("n-best transcript", "n-best ट्रांसक्रिप्ट")}
          body={line.nBest.map((h, i) => `${i + 1}. ${h}`).join(" · ")}
        />
      )}
      {line.intentBadge && <RailRow label={pick("Safety / intent", "सुरक्षा / इरादा")} body={line.intentBadge} />}
      {typeof line.turnLatencyMs === "number" && (
        <RailRow label={pick("Turn latency", "टर्न विलंब")} body={`${line.turnLatencyMs} ms`} />
      )}
      {typeof line.confidence === "number" && (
        <RailRow label={pick("STT confidence", "STT विश्वास")} body={`${Math.round(line.confidence * 100)}%`} />
      )}
    </div>
  );
}

function RailRow({ label, body }: { label: string; body: string }) {
  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-mono text-xs leading-relaxed">{body}</p>
    </div>
  );
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

export function Keypad({ expect, onKey }: { expect: Expect | null; onKey: (key: string) => void }) {
  const options = expect ? keypadOptions(expect) : [];
  const { locale, pick } = useI18n();
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label={pick("Phone keypad", "फ़ोन कीपैड")}>
      {KEYS.map((k) => {
        const opt = options.find((o) => o.key === k);
        return (
          <button
            key={k}
            type="button"
            onClick={() => onKey(k)}
            className={cn(
              "flex h-14 flex-col items-center justify-center rounded-2xl text-2xl font-semibold transition-colors",
              opt ? "bg-[#0D7C66] text-white ring-1 ring-[#5CC8AE]/50 hover:bg-[#0a6b58]" : "bg-white/10 text-white hover:bg-white/20",
            )}
          >
            {k}
            {opt && (
              <span className="text-[0.7rem] leading-none font-medium">
                {isEnglishUi(locale) ? opt.label : opt.hi}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ExerciseCard({
  exercise,
  count,
}: {
  exercise: NonNullable<SpokenLine["exercise"]>;
  count: SpokenLine["count"] | null;
}) {
  const { pick } = useI18n();
  return (
    <div className="rounded-2xl bg-white/10 p-4 text-center">
      <p className="text-sm text-white/60">
        {pick(`Exercise ${exercise.index + 1} of ${exercise.total}`, `कसरत ${exercise.index + 1}/${exercise.total}`)}
      </p>
      <p className="mt-1 text-lg font-semibold">{exercise.english}</p>
      <p className="text-sm text-white/70">{exercise.name}</p>
      {count && (
        <div className="mt-3" aria-live="assertive">
          <p className="text-6xl font-semibold tabular-nums">{count.value}</p>
          <p className="text-sm text-white/70">
            {pick(`of ${count.total} ${count.unit === "seconds" ? "seconds" : "times"}`, `${count.total} ${count.unit === "seconds" ? "सेकंड" : "बार"} में से`)}
          </p>
          <div className="mx-auto mt-2 h-2 max-w-48 overflow-hidden rounded-full bg-white/15">
            <div className="h-full origin-left rounded-full bg-[#5CC8AE] transition-transform duration-300" style={{ transform: `scaleX(${count.value / count.total})` }} />
          </div>
        </div>
      )}
    </div>
  );
}

export function CallResult({
  session,
  messages,
  alerts,
  familyName,
  onCallAgain,
}: {
  session: SessionRecord;
  messages: WhatsAppMessage[];
  alerts: Alert[];
  familyName: string;
  onCallAgain: () => void;
}) {
  const meta = STATUS_META[session.status];
  const { locale, pick } = useI18n();
  const pain = (p: SessionRecord["painBefore"]) => (p ? (isEnglishUi(locale) ? PAIN_LABEL[p].en : PAIN_LABEL[p].hi) : "—");
  return (
    <div className="space-y-4">
      {session.redFlag && (
        <div className="flex gap-3 rounded-2xl bg-red-600 p-4 text-white" role="alert">
          <TriangleAlert className="size-7 shrink-0" aria-hidden />
          <div>
            <p className="text-lg font-semibold">{pick(`Urgent alert sent to ${familyName}`, `${familyName} को ज़रूरी अलर्ट भेजा गया`)}</p>
            <p>
              {redFlagReason(session.redFlag)} — &ldquo;{session.redFlag.quote}&rdquo;
            </p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-muted-foreground">{pick("Status", "स्थिति")}</p>
          <span className={cn("mt-1 inline-block rounded-md px-2 py-0.5 text-sm font-medium ring-1", meta.chip)}>{isEnglishUi(locale) ? meta.en : meta.hi}</span>
        </div>
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-muted-foreground">{pick("Exercises", "कसरत")}</p>
          <p className="text-xl font-semibold">
            {session.exercisesDone}/{session.exercisesTotal}
          </p>
        </div>
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-muted-foreground">{pick("Pain before → after", "दर्द पहले → बाद")}</p>
          <p className="text-base font-semibold">
            {pain(session.painBefore)} → {pain(session.painAfter)}
          </p>
        </div>
      </div>
      <div className="rounded-2xl bg-whatsapp-bg p-3">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-whatsapp-dark">
          <MessageCircle className="size-4" aria-hidden /> {pick(`WhatsApp to ${familyName}`, `${familyName} को WhatsApp`)}
          {alerts.length > 0 && (
            <span className="text-red-700">
              · {alerts.length} {pick(alerts.length === 1 ? "urgent alert" : "urgent alerts", "ज़रूरी अलर्ट")}
            </span>
          )}
        </p>
        <div className="space-y-2">
          {messages.map((m) => (
            <WhatsAppBubble key={m.id} message={m} />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {/* This screen belongs to the elder: family pages are role-protected, so link to the elder's own pages. */}
        <Link href="/elder/history" className={cn(buttonVariants({ variant: "default" }), "h-12 px-4 text-base")}>
          <CalendarHeart aria-hidden /> {pick("Past sessions", "पिछली कसरत")}
        </Link>
        <Link href="/elder" className={cn(buttonVariants({ variant: "outline" }), "h-12 px-4 text-base")}>
          <Home aria-hidden /> {pick("Home", "होम")}
        </Link>
        <button type="button" onClick={onCallAgain} className={cn(buttonVariants({ variant: "ghost" }), "h-12 px-4 text-base")}>
          <PhoneCall aria-hidden /> {pick("Call again", "फिर से कॉल")}
        </button>
      </div>
    </div>
  );
}
