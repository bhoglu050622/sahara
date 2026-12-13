"use client";

import { useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Phone, Shield } from "lucide-react";
import { familySeed } from "@/lib/family/view-model";
import { formatClock } from "@/lib/conversation/language";
import { GREETINGS } from "@/components/hydrogen/greetings";
import { PressSpring } from "@/components/ui/motion-primitives";
import { cn } from "@/lib/utils";

const rowBtn =
  "flex w-full min-h-16 min-w-0 items-center gap-3 rounded-tile px-1 py-2 text-left transition-colors hover:bg-paper-2 focus-visible:outline-none focus-visible:shadow-focus";

export type VoicePace = "slow" | "normal";

type RowProps = {
  pick: (en: string, hi: string) => string;
};

export function LanguageRow({
  pick,
  label,
  value,
  onOpen,
}: RowProps & { label: string; value: string; onOpen: () => void }) {
  return (
    <button type="button" className={rowBtn} onClick={onOpen}>
      <span className="min-w-0 flex-1">
        <span className="block text-caption text-ink-3">{label}</span>
        <span className="block truncate font-[family-name:var(--font-mukta)] text-elder font-semibold text-ink">{value}</span>
      </span>
      <ChevronRight className="size-6 shrink-0 text-ink-3" aria-hidden />
    </button>
  );
}

export function TimeRow({
  pick,
  time,
  onChange,
}: RowProps & { time: string; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const label = pick("Morning time", "सुबह का समय");
  const display = formatClock(time);
  const openPicker = () => {
    const node = inputRef.current;
    if (!node) return;
    try {
      node.showPicker?.();
    } catch {
      node.focus();
    }
  };
  return (
    <TimeRowWrap>
      <button type="button" className={cn(rowBtn, "pr-0")} onClick={openPicker}>
        <span className="min-w-0 flex-1">
          <span className="block text-caption text-ink-3">{label}</span>
          <span className="block font-mono text-elder font-semibold tabular-nums text-ink">{display} IST</span>
          <span className="block text-caption text-ink-3">{pick("Tap to adjust", "बदलने के लिए टैप करें")}</span>
        </span>
        <ChevronRight className="size-6 shrink-0 text-ink-3" aria-hidden />
      </button>
      <input
        ref={inputRef}
        type="time"
        value={time}
        onChange={(e) => onChange(e.target.value)}
        className="sr-only"
        aria-label={`${label} · ${display}`}
      />
    </TimeRowWrap>
  );
}

function TimeRowWrap({ children }: { children: ReactNode }) {
  return <div className="relative min-w-0">{children}</div>;
}

export function PhysioRow({ pick }: RowProps) {
  const { physio } = familySeed;
  return (
    <StaticRow>
      <Thumb
        src="/v4-media/video-companion-physio.png"
        alt={pick("Dr. Neha Mehta, physiotherapist", "डॉ. नेहा मेहता, फ़िज़ियोथेरेपिस्ट")}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-caption text-ink-3">{pick("Your physiotherapist", "आपकी फ़िज़ियो")}</span>
        <span className="block text-elder font-semibold text-ink">{physio.name}</span>
        <span className="block text-caption leading-snug text-ink-2">
          {pick("Week 3 · Knee & mobility", "Week 3 · घुटना और गतिशीलता")}
        </span>
      </span>
    </StaticRow>
  );
}

export function FamilyRow({
  pick,
  familyName,
  familyCity,
  phoneE164,
}: RowProps & { familyName: string; familyCity: string; phoneE164: string }) {
  const digits = phoneE164.replace(/\D/g, "");
  const tel = digits ? `tel:+${digits.startsWith("91") ? digits : `91${digits}`}` : undefined;
  const firstName = familyName.split(/\s+/)[0] ?? familyName;
  return (
    <FieldStack>
      <StaticRow className="px-1">
        <Thumb
          src="/v4-media/rohit-bengaluru-whatsapp.png"
          alt=""
        />
        <span className="min-w-0 flex-1">
          <span className="block text-caption text-ink-3">{pick("Your family", "आपका परिवार")}</span>
          <span className="block font-[family-name:var(--font-mukta)] text-elder font-semibold text-ink">
            {firstName}
            <span className="font-normal text-ink-2"> ({familyCity})</span>
          </span>
        </span>
      </StaticRow>
      {tel ? (
        <Link
          href={tel}
          className="mt-2 flex min-h-16 w-full items-center justify-center gap-2 rounded-btn border border-rule bg-paper text-elder font-semibold text-neem-700 transition-colors hover:bg-neem-50 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.98]"
        >
          <Phone className="size-6" aria-hidden />
          {pick(`Call ${firstName}`, `${firstName} को कॉल करें`)}
        </Link>
      ) : (
        <p className="mt-2 rounded-tile bg-paper-2 px-3 py-3 text-caption text-ink-2" role="status">
          {pick("Rohit's number is not saved yet. Rohit can add it from family settings.", "रोहित का नंबर अभी सेव नहीं है। रोहित परिवार सेटिंग से जोड़ सकते हैं।")}
        </p>
      )}
    </FieldStack>
  );
}

export function VoicePaceRow({
  pick,
  value,
  onChange,
}: RowProps & { value: VoicePace; onChange: (v: VoicePace) => void }) {
  const label = pick("Voice speed", "आवाज़ की गति");
  return (
    <div className="min-h-16 px-1 py-2">
      <p className="text-caption text-ink-3">{label}</p>
      <div
        role="radiogroup"
        aria-label={label}
        className="mt-2 grid grid-cols-2 gap-2"
      >
        {(
          [
            { id: "slow" as const, en: "Slow", hi: "धीमी" },
            { id: "normal" as const, en: "Normal", hi: "सामान्य" },
          ] as const
        ).map((opt) => {
          const selected = value === opt.id;
          return (
            <PressSpring
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.id)}
              className={cn(
                "min-h-16 rounded-btn text-elder font-semibold ring-1",
                selected ? "bg-terracotta text-sheet ring-terracotta" : "bg-paper text-ink ring-rule hover:bg-paper-2",
              )}
            >
              {pick(opt.en, opt.hi)}
            </PressSpring>
          );
        })}
      </div>
    </div>
  );
}

export function PrivacyRow({ pick }: RowProps) {
  return (
    <StaticRow>
      <span className="grid size-14 shrink-0 place-items-center rounded-tile border border-rule bg-paper-2 text-neem-700">
        <Shield className="size-7" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-caption text-ink-3">{pick("Camera & privacy", "कैमरा और गोपनीयता")}</span>
        <span className="block text-elder leading-snug text-ink">
          {pick("Video never uploads to the cloud.", "वीडियो कभी अपलोड नहीं होता।")}
        </span>
        <span className="block text-caption text-ink-2">
          {pick("Processing stays on this phone whenever possible.", "जहाँ हो सके, सब इसी फ़ोन पर रहता है।")}
        </span>
      </span>
    </StaticRow>
  );
}

export function greetingLabel(id: string): string {
  return GREETINGS.find((g) => g.id === id)?.script ?? GREETINGS[0].script;
}

function StaticRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex min-h-16 min-w-0 items-center gap-3 py-2", className)}>{children}</div>;
}

function FieldStack({ children }: { children: ReactNode }) {
  return <div className="min-w-0 py-1">{children}</div>;
}

function Thumb({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative size-14 shrink-0 overflow-hidden rounded-tile border border-rule bg-paper-2">
      <Image src={src} alt={alt} fill sizes="56px" className="object-cover" />
    </div>
  );
}