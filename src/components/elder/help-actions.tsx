"use client";

import { useId, useMemo, useRef, useEffect } from "react";
import {
  Activity,
  CheckCircle2,
  Footprints,
  HeartPulse,
  Loader2,
  MessageCircle,
  Phone,
  Zap,
} from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { displayFamilyName } from "@/lib/i18n/persona-display";
import { formatPhone, normalizeIndianPhone } from "@/lib/validation";
import type { WhatsAppMessage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PressSpring } from "@/components/ui/motion-primitives";

const HELP_WHATSAPP_DRAFT = "पापा जी को मदद चाहिए";
const FOCUS_RING =
  "focus-visible:outline-none focus-visible:shadow-focus focus-visible:ring-0";

const RED_FLAGS = [
  { Icon: HeartPulse, hi: "सीने में दर्द", en: "Chest pain" },
  { Icon: Activity, hi: "चक्कर", en: "Dizziness" },
  { Icon: Zap, hi: "तेज़ जोड़ों का दर्द", en: "Sharp joint pain" },
  { Icon: Footprints, hi: "गिरना", en: "A fall" },
] as const;

function waMeUrl(phone: string, body: string): string | null {
  const normalized = normalizeIndianPhone(phone) ?? (phone.startsWith("+") ? phone : null);
  if (!normalized) return null;
  const digits = normalized.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

function telHref(phone: string): string | null {
  const normalized = normalizeIndianPhone(phone) ?? (phone.replace(/\s/g, "").match(/^\+?\d{10,15}$/) ? phone.replace(/\s/g, "") : null);
  if (!normalized) return null;
  return `tel:${normalized.replace(/\s/g, "")}`;
}

function useVerifiedHelpAlert(messages: WhatsAppMessage[] | undefined) {
  return useMemo(() => {
    if (!messages?.length) return false;
    const cutoff = Date.now() - 20 * 60 * 1000;
    return messages.some((m) => {
      if (m.kind !== "alert" && !m.body.includes(HELP_WHATSAPP_DRAFT)) return false;
      if (m.status === "failed" || m.error) return false;
      const created = Date.parse(m.createdAt);
      if (Number.isNaN(created) || created < cutoff) return false;
      return (
        m.status === "sent" ||
        m.status === "simulated" ||
        m.deliveryStage === "sent" ||
        m.deliveryStage === "delivered" ||
        m.deliveryStage === "read"
      );
    });
  }, [messages]);
}

export function HelpActions({
  familyName,
  familyPhone,
  messages,
  loading,
  error,
  onRetry,
}: {
  familyName?: string;
  familyPhone?: string;
  messages?: WhatsAppMessage[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const { pick, locale } = useI18n();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const checklistId = useId();
  const verifiedAlert = useVerifiedHelpAlert(messages);

  const displayName = familyName ? displayFamilyName(locale, familyName) : pick("Rohit Prasad", "रोहित प्रसाद");
  const sonCity = pick("Bengaluru", "बेंगलुरु");
  const telFamily = familyPhone ? telHref(familyPhone) : null;
  const waLink = familyPhone ? waMeUrl(familyPhone, HELP_WHATSAPP_DRAFT) : null;
  const maskedPhone = familyPhone ? formatPhone(normalizeIndianPhone(familyPhone) ?? familyPhone) : null;

  useEffect(() => {
    if (!loading && !error) headingRef.current?.focus();
  }, [loading, error]);

  if (loading) {
    return (
      <HelpActionsSkeleton pick={pick} />
    );
  }

  if (error) {
    return (
      <p
        className="rounded-card border border-laal/40 bg-laal-50 px-4 py-4 text-elder text-laal-dark"
        role="alert"
      >
        {pick("Could not load your contacts. Please try again.", "संपर्क नहीं खुले। दोबारा कोशिश करें।")}
        <PressSpring
          type="button"
          onClick={onRetry}
          className={cn(
            "mt-4 flex min-h-14 w-full items-center justify-center rounded-btn bg-terracotta px-4 text-elder font-semibold text-white",
            FOCUS_RING,
          )}
        >
          {pick("Try again", "फिर कोशिश करें")}
        </PressSpring>
      </p>
    );
  }

  return (
    <article
      className="mx-auto flex min-w-0 max-w-[560px] flex-col gap-6 pb-4"
      aria-labelledby="elder-sos-heading"
    >
      <header className="min-w-0 space-y-2 text-center">
        <h1
          id="elder-sos-heading"
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-[clamp(1.75rem,6vw,2.5rem)] font-semibold leading-snug tracking-[-0.02em] text-ink"
        >
          <span lang="hi">क्या आपको मदद चाहिए?</span>
        </h1>
        <p lang="en" className="text-elder text-ink-2">
          {pick("Tap a button below. Sahara will not call for you.", "नीचे बटन दबाएँ। सहारा आपकी जगह कॉल नहीं करेगा।")}
        </p>
      </header>

      {verifiedAlert ? (
        <div
          className="flex min-w-0 items-start gap-3 rounded-card border border-neem/35 bg-neem-50 px-4 py-4 text-elder text-neem-800 shadow-[0_1px_0_rgb(28_24_19/0.04)]"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-neem" aria-hidden strokeWidth={2} />
          <div className="min-w-0 text-start">
            <p lang="hi" className="font-semibold">
              संदेश भेज दिया — {displayName.split(" ")[0] ?? "रोहित"} को खबर मिल गई
            </p>
            <p lang="en" className="mt-1 text-body text-neem-700">
              {pick("Family alert was delivered by Sahara.", "परिवार को सहारा से अलर्ट पहुँचा।")}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col gap-3">
        <a
          href="tel:112"
          data-testid="elder-sos-call-112"
          className={cn(
            "flex min-h-[5.5rem] w-full min-w-0 items-center justify-center gap-3 rounded-btn bg-laal px-4 text-center text-elder font-bold text-white shadow-warm",
            "transition-colors hover:bg-laal-dark active:bg-laal-dark",
            FOCUS_RING,
          )}
        >
          <Phone className="size-8 shrink-0" aria-hidden strokeWidth={2} />
          <span lang="hi">अभी 112 पर कॉल करें</span>
        </a>
        <p lang="en" className="text-center text-caption text-ink-3">
          {pick("National emergency · opens your phone dialer", "राष्ट्रीय आपातकाल · फ़ोन डायलर खुलेगा")}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        {telFamily ? (
          <a
            href={telFamily}
            className={cn(
              "flex min-h-[4.5rem] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-btn border-2 border-rule bg-sheet px-4 py-3 text-center shadow-[0_1px_0_rgb(28_24_19/0.04)]",
              "text-elder font-semibold text-ink transition-colors hover:border-terracotta/40 hover:bg-terracotta-50/50 active:bg-paper-2",
              FOCUS_RING,
            )}
          >
            <span className="flex items-center justify-center gap-2">
              <Phone className="size-6 shrink-0 text-terracotta" aria-hidden />
              <span lang="hi">
                रोहित को कॉल करें · {sonCity}
              </span>
            </span>
            {maskedPhone ? (
              <span className="font-mono text-body font-medium tabular-nums text-ink-2">{maskedPhone}</span>
            ) : null}
          </a>
        ) : (
          <DisabledContactCard
            title={pick("Call Rohit", "रोहित को कॉल करें")}
            reason={pick(
              "Rohit's number is not saved yet. Ask your family to add it in settings.",
              "रोहित का नंबर अभी सेव नहीं है। परिवार से सेटिंग में जोड़ने को कहिए।",
            )}
          />
        )}

        {waLink ? (
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex min-h-[4.5rem] w-full min-w-0 items-center justify-center gap-3 rounded-btn bg-wa-header px-4 text-center text-elder font-semibold text-white shadow-[0_1px_0_rgb(28_24_19/0.04)]",
              "transition-colors hover:brightness-95 active:brightness-90",
              FOCUS_RING,
            )}
          >
            <MessageCircle className="size-7 shrink-0" aria-hidden strokeWidth={2} />
            <span lang="hi">रोहित को WhatsApp संदेश भेजें</span>
          </a>
        ) : (
          <DisabledContactCard
            title={pick("Message Rohit on WhatsApp", "रोहित को WhatsApp संदेश")}
            reason={pick(
              "We need Rohit's WhatsApp number before you can send a message.",
              "संदेश के लिए रोहित का WhatsApp नंबर चाहिए।",
            )}
          />
        )}

        {waLink ? (
          <p className="rounded-tile border border-rule bg-paper-2/80 px-3 py-2 text-center text-body text-ink-2">
            <span lang="hi" className="font-devanagari">
              संदेश: «{HELP_WHATSAPP_DRAFT}»
            </span>
            <span className="mt-1 block text-caption text-ink-3" lang="en">
              {pick("Opens WhatsApp — tap send there yourself.", "WhatsApp खुलेगा — वहाँ जाकर भेजें।")}
            </span>
          </p>
        ) : null}
      </div>

      <section
        className="rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)]"
        aria-labelledby="elder-sos-stop-hint"
      >
        <div className="flex min-w-0 gap-4">
          <NineKeyIllustration />
          <div className="min-w-0 flex-1 space-y-2">
            <h2 id="elder-sos-stop-hint" className="text-elder font-semibold text-ink">
              <span lang="hi">कसरत के दौरान</span>
            </h2>
            <p lang="hi" className="font-devanagari text-elder leading-relaxed text-ink-2">
              9 दबाएँ या बोलें &ldquo;रुको&rdquo; — सहारा तुरंत रुक जाएगी
            </p>
            <p lang="en" className="text-body text-ink-3">
              {pick("No need to open this screen during exercise.", "कसरत में इस स्क्रीन की ज़रूरत नहीं।")}
            </p>
          </div>
        </div>
      </section>

      <section className="min-w-0 space-y-4" aria-labelledby={checklistId}>
        <h2 id={checklistId} className="text-elder font-semibold text-ink">
          <span lang="hi">इनमें से कुछ हो तो कसरत रोकें</span>
        </h2>
        <ul className="min-w-0 space-y-2">
          {RED_FLAGS.map(({ Icon, hi, en }) => (
            <li
              key={hi}
              className="flex min-h-14 min-w-0 items-center gap-3 rounded-tile border border-rule bg-paper-2/60 px-4 py-3"
            >
              <Icon className="size-7 shrink-0 text-laal-dark" aria-hidden strokeWidth={1.75} />
              <span className="min-w-0 text-elder font-medium text-ink">
                <span lang="hi">{hi}</span>
                <span className="sr-only"> · {en}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-body leading-relaxed text-ink-2">
        <span lang="hi">शांत रहें — बैठ जाएँ, पानी पिएँ। ज़रूरत हो तो 112 या परिवार को कॉल करें।</span>
      </p>
    </article>
  );
}

function NineKeyIllustration() {
  return (
    <div
      className="grid size-16 shrink-0 place-items-center rounded-tile border-2 border-rule bg-paper-2 font-display text-[2rem] font-bold leading-none text-ink shadow-[0_1px_0_rgb(28_24_19/0.04)]"
      aria-hidden
    >
      9
    </div>
  );
}

function DisabledContactCard({ title, reason }: { title: string; reason: string }) {
  return (
    <div className="rounded-card border border-dashed border-rule bg-paper-2/50 px-4 py-4 text-center">
      <p className="text-elder font-semibold text-ink-3">{title}</p>
      <p className="mt-2 text-body text-ink-3">{reason}</p>
    </div>
  );
}

function HelpActionsSkeleton({ pick }: { pick: (en: string, hi: string) => string }) {
  return (
    <div className="mx-auto max-w-[560px] space-y-4" aria-busy="true" aria-label={pick("Loading help options", "मदद विकल्प लोड हो रहे हैं")}>
      <p className="sr-only">{pick("Loading", "लोड हो रहा है")}</p>
      <div className="flex justify-center py-8">
        <Loader2 className="size-10 animate-spin text-ink-3" aria-hidden />
      </div>
      <div className="h-[5.5rem] animate-pulse rounded-btn bg-paper-2" />
      <div className="h-[4.5rem] animate-pulse rounded-btn bg-paper-2" />
      <div className="h-[4.5rem] animate-pulse rounded-btn bg-paper-2" />
    </div>
  );
}