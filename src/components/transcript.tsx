"use client";

import { useEffect, useRef, useState } from "react";
import { Hash, Keyboard, Mic, MousePointerClick } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InputVia, TranscriptLine } from "@/lib/types";
import { useI18n } from "@/components/i18n-provider";
import { useDebug } from "@/lib/debug";
import { isEnglishUi, isLatinMarketingUi, type UiLocale } from "@/lib/i18n";
import { PAIN_LABEL } from "@/lib/summary";
import { resolveTranscriptLineText } from "@/lib/stats";

const VIA_ICON: Record<InputVia, typeof Mic> = { voice: Mic, typed: Keyboard, tap: MousePointerClick, keypad: Hash };
const VIA_LABEL: Record<InputVia, { en: string; hi: string }> = {
  voice: { en: "spoken", hi: "बोला" },
  typed: { en: "typed", hi: "लिखा" },
  tap: { en: "tapped", hi: "बटन" },
  keypad: { en: "keypad", hi: "कीपैड" },
};

function clock(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function painFromBadge(badge?: string): "low" | "medium" | "high" | null {
  if (!badge) return null;
  const m = badge.match(/pain(?:_after)?:([a-z]+)/i) ?? badge.match(/intent:\s*pain:([a-z]+)/i);
  if (!m) return null;
  const v = m[1];
  if (v === "low" || v === "medium" || v === "high") return v;
  return null;
}

function painLabel(level: "low" | "medium" | "high", locale: UiLocale): string {
  const row = PAIN_LABEL[level];
  if (isEnglishUi(locale)) return row.en;
  if (isLatinMarketingUi(locale)) return row.roman;
  return row.hi;
}

function viaCaption(via: InputVia, locale: UiLocale): string {
  if (isEnglishUi(locale)) return VIA_LABEL[via].en;
  if (isLatinMarketingUi(locale)) {
    const latn: Record<InputVia, string> = { voice: "bola", typed: "likha", tap: "button", keypad: "keypad" };
    return latn[via];
  }
  return VIA_LABEL[via].hi;
}

function PainChip({ level, locale }: { level: "low" | "medium" | "high"; locale: UiLocale }) {
  const cfg = {
    low: { dots: 1, className: "border-pain-kam bg-pain-kam-bg text-ink" },
    medium: { dots: 2, className: "border-pain-thoda bg-pain-thoda-bg text-ink" },
    high: { dots: 3, className: "border-pain-bahut bg-pain-bahut-bg text-ink" },
  }[level];
  const label = painLabel(level, locale);
  return (
    <span className={cn("ml-2 inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-deva text-small font-semibold", cfg.className)}>
      <span className="inline-flex gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("size-2 rounded-full border border-current", i < cfg.dots && "bg-current")} />
        ))}
      </span>
      {label}
    </span>
  );
}

export function Transcript({
  lines,
  elderLabel,
  autoScroll = true,
  className,
  emptyText,
  variant = "bubbles",
  activeIndex,
  callLocale,
  latinToggle = false,
  defaultLatin,
}: {
  lines: TranscriptLine[];
  elderLabel?: string;
  autoScroll?: boolean;
  className?: string;
  emptyText?: string;
  variant?: "bubbles" | "ledger";
  /** Ledger replay: highlight the line at this index. */
  activeIndex?: number;
  /** Spoken script locale (hi/pa/en-IN) for default script choice. */
  callLocale?: UiLocale | string;
  /** Show “Latin script” toggle (history / replay). */
  latinToggle?: boolean;
  defaultLatin?: boolean;
}) {
  const endRef = useRef<HTMLLIElement>(null);
  const { locale, pick, t } = useI18n();
  const debug = useDebug();
  const initialLatin = defaultLatin ?? (isLatinMarketingUi(locale) || callLocale === "en-IN");
  const [latin, setLatin] = useState(initialLatin);

  const lineText = (line: TranscriptLine) =>
    resolveTranscriptLineText(line, {
      latin,
      callLocale: callLocale ?? "hi",
      t: (key) => t(key as Parameters<typeof t>[0]),
    });

  useEffect(() => {
    if (!autoScroll || !endRef.current) return;
    // Scroll only the transcript's own scroll box. scrollIntoView would also scroll the page,
    // which on phones drags the call screen (and its answer buttons) out of view on every line.
    let box: HTMLElement | null = endRef.current.parentElement;
    while (box && box !== document.body) {
      const oy = getComputedStyle(box).overflowY;
      if ((oy === "auto" || oy === "scroll") && box.scrollHeight > box.clientHeight) break;
      box = box.parentElement;
    }
    if (box && box !== document.body) box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [lines.length, autoScroll]);

  if (!lines.length) {
    return <p className={cn("py-8 text-center text-muted-foreground", className)}>{emptyText ?? pick("The conversation will appear here.", "बातचीत यहाँ दिखेगी।")}</p>;
  }

  const toggle =
    latinToggle && !isLatinMarketingUi(locale) ? (
      <button
        type="button"
        className="mb-2 text-sm font-medium text-pen underline-offset-2 hover:underline"
        onClick={() => setLatin((v) => !v)}
        aria-pressed={latin}
      >
        {latin ? t("history.hideLatin") : t("history.showLatin")}
      </button>
    ) : null;

  if (variant === "ledger") {
    return (
      <div>
        {toggle}
        <ol className={cn("tx-ledger divide-y divide-rule", className)} aria-live="polite" data-transcript>
        {lines.map((line, i) => {
          if (line.speaker === "system") {
            return (
              <li key={i} className="grid grid-cols-[5.25rem_1fr] gap-3 py-2.5 text-center text-small text-ink-3">
                <span className="font-mono">{clock(line.at)}</span>
                <span>{lineText(line)}</span>
              </li>
            );
          }
          const isSahara = line.speaker === "sahara";
          const isElder = line.speaker === "elder";
          const pain = isElder ? painFromBadge(line.intentBadge) : null;
          const who = isSahara ? pick("Sahara", "सहारा") : (elderLabel ?? pick("Elder", "बुज़ुर्ग"));
          return (
            <li
              key={i}
              className={cn(
                "grid grid-cols-[5.25rem_1fr] gap-3 py-2.5 motion-safe:animate-arrive",
                isElder && "text-neem-800",
                typeof activeIndex === "number" && i === activeIndex && "bg-dhoop-100/90 ring-1 ring-dhoop-300",
                typeof activeIndex !== "number" && i === lines.length - 1 && "bg-gradient-to-r from-dhoop-100/80 to-transparent",
              )}
            >
              <span className="font-mono text-caption text-ink-3">{clock(line.at)}</span>
              <div>
                <p
                  className={cn(
                    "text-caption font-semibold text-ink-3",
                    !isLatinMarketingUi(locale) && !isEnglishUi(locale) && "font-deva",
                  )}
                >
                  {who}
                  {isElder && line.via === "voice" && (
                    <span className="font-normal"> · {viaCaption("voice", locale)}</span>
                  )}
                </p>
                <p className={cn("text-small font-medium leading-snug", isElder ? "text-neem-800" : "text-ink")}>
                  {lineText(line)}
                  {pain ? <PainChip level={pain} locale={locale} /> : null}
                </p>
              </div>
            </li>
          );
        })}
        <li ref={endRef} aria-hidden className="h-0 list-none" />
      </ol>
      </div>
    );
  }

  return (
    <div>
      {toggle}
      <ol className={cn("space-y-3", className)} aria-live="polite" data-transcript>
      {lines.map((line, i) => {
        if (line.speaker === "system") {
          return (
            <li key={i} className="text-center text-sm text-muted-foreground">
              <span className="rounded-full bg-muted px-3 py-1">{lineText(line)}</span>
            </li>
          );
        }
        const isSahara = line.speaker === "sahara";
        const Icon = line.via ? VIA_ICON[line.via] : null;
        return (
          <li key={i} className={cn("flex motion-safe:animate-arrive", isSahara ? "justify-start" : "justify-end")}>
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm",
                isSahara ? "rounded-tl-sm bg-secondary text-secondary-foreground" : "rounded-tr-sm bg-primary text-primary-foreground",
              )}
            >
              <div className="mb-0.5 flex items-center gap-2 text-xs font-semibold opacity-80">
                <span>{isSahara ? pick("Sahara", "सहारा") : (elderLabel ?? pick("Elder", "बुज़ुर्ग"))}</span>
                <span className="font-normal tabular-nums">{clock(line.at)}</span>
                {Icon && line.via && (
                  <span
                    className="inline-flex items-center gap-1 font-normal"
                    title={viaCaption(line.via, locale)}
                  >
                    <Icon className="size-3.5" aria-hidden /> {viaCaption(line.via, locale)}
                  </span>
                )}
                {typeof line.confidence === "number" && (
                  <span className="font-normal tabular-nums">{Math.round(line.confidence * 100)}%</span>
                )}
              </div>
              {debug && !isSahara && line.intentBadge && (
                <p className={cn("mb-1 text-xs font-semibold", line.intentBadge.includes("red") ? "text-red-200" : "opacity-90")}>
                  {line.intentBadge}
                </p>
              )}
              <p className="text-base leading-relaxed">{lineText(line)}</p>
            </div>
          </li>
        );
      })}
      <li ref={endRef} aria-hidden className="h-0 list-none" />
    </ol>
    </div>
  );
}
