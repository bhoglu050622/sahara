"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { PressSpring, Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { useAppState } from "@/lib/client/use-app-state";
import { useI18n } from "@/components/i18n-provider";
import { familySeed } from "@/lib/family/view-model";
import { elderSeed } from "@/lib/elder/view-model";
import { isEnglishUi } from "@/lib/i18n";
import {
  displayCity,
  displayElderName,
  displayFamilyName,
  localizeDemoElderFields,
} from "@/lib/i18n/persona-display";
import {
  greetingIdFromElder,
  languageFromGreetingId,
  localeFromGreetingId,
} from "@/components/pages/family-schedule/schedule-utils";
import { LanguageSheet } from "./language-sheet";
import {
  FamilyRow,
  LanguageRow,
  PhysioRow,
  PrivacyRow,
  TimeRow,
  VoicePaceRow,
  greetingLabel,
  type VoicePace,
} from "./profile-rows";
import { cn } from "@/lib/utils";

const VOICE_PACE_KEY = "sahara-elder-voice-pace";
const card =
  "min-w-0 rounded-card border border-rule bg-sheet shadow-[0_1px_0_rgb(28_24_19/0.04)]";

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function ElderProfileContent() {
  const { data, loading, error, refresh } = useAppState();
  const { locale, pick } = useI18n();
  const [langOpen, setLangOpen] = useState(false);
  const [greetingId, setGreetingId] = useState("hi");
  const [callTime, setCallTime] = useState<string>(familySeed.callTime);
  const [voicePace, setVoicePace] = useState<VoicePace>("slow");
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const hydrated = useRef(false);

  const elder = data?.elder;

  useEffect(() => {
    if (!elder || hydrated.current) return;
    hydrated.current = true;
    setGreetingId(greetingIdFromElder(elder));
    setCallTime(elder.callTime);
    try {
      const stored = localStorage.getItem(VOICE_PACE_KEY);
      if (stored === "normal" || stored === "slow") setVoicePace(stored);
    } catch {
      /* ignore */
    }
  }, [elder]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const display = useMemo(() => {
    if (!elder) {
      return {
        name: elderSeed.name,
        city: familySeed.elder.city,
        age: familySeed.elder.age,
        familyName: familySeed.son.name,
        familyCity: familySeed.son.city,
        familyPhone: "",
      };
    }
    const localized =
      elder.isDemo && !isEnglishUi(locale)
        ? localizeDemoElderFields(locale, {
            name: elder.name,
            salutation: elder.salutation,
            city: elder.city,
            familyName: elder.familyName,
          })
        : null;
    return {
      name: localized?.name ?? (isEnglishUi(locale) ? elder.name : displayElderName(locale, elder.name)),
      city: localized?.city ?? displayCity(locale, elder.city || familySeed.elder.city),
      age: elder.age ?? familySeed.elder.age,
      familyName: localized?.familyName ?? displayFamilyName(locale, elder.familyName),
      familyCity: familySeed.son.city,
      familyPhone: elder.familyWhatsapp,
    };
  }, [elder, locale]);

  const baselineGreeting = elder ? greetingIdFromElder(elder) : "hi";
  const baselineTime = elder?.callTime ?? familySeed.callTime;
  const localeBaseline = elder?.callLocale ?? localeFromGreetingId(baselineGreeting);

  const dirty =
    !!elder &&
    (greetingId !== baselineGreeting ||
      callTime !== baselineTime ||
      localeFromGreetingId(greetingId) !== localeBaseline);

  const persistVoicePace = useCallback((pace: VoicePace) => {
    setVoicePace(pace);
    setStatus("idle");
    try {
      localStorage.setItem(VOICE_PACE_KEY, pace);
    } catch {
      /* ignore */
    }
  }, []);

  const save = async () => {
    if (!elder) return;
    setStatus("saving");
    setSaveError(null);
    const nextLocale = localeFromGreetingId(greetingId);
    const language = languageFromGreetingId(greetingId);
    try {
      const res = await fetch("/api/elder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...elder,
          callTime,
          language,
          callLocale: nextLocale,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? pick("Could not save", "सेव नहीं हुआ"));
      setStatus("saved");
      setToast(pick("Saved.", "सेव हो गया।"));
      await refresh();
    } catch (err) {
      setStatus("error");
      setSaveError((err as Error).message);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center" role="status">
        <Loader2 className="size-10 animate-spin text-ink-2" aria-label={pick("Loading", "लोड हो रहा है")} />
      </div>
    );
  }

  if (error || !elder) {
    return (
      <Reveal className="mx-auto max-w-[560px] space-y-4 rounded-card border border-rule bg-sheet p-6">
        <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-semibold">
          {pick("Profile", "प्रोफ़ाइल")}
        </h1>
        <p className="text-elder text-ink-2" role="alert">
          {pick("Could not load your profile. Please try again.", "प्रोफ़ाइल नहीं खुली। फिर कोशिश करें।")}
        </p>
        <PressSpring
          type="button"
          onClick={() => void refresh()}
          className="min-h-16 rounded-btn bg-terracotta px-6 text-elder font-semibold text-sheet"
        >
          {pick("Try again", "फिर कोशिश करें")}
        </PressSpring>
      </Reveal>
    );
  }

  const languageValue = greetingLabel(greetingId);
  const langLabel = pick("Language", "भाषा");

  return (
    <div className="mx-auto min-w-0 max-w-[560px] space-y-6 pb-28">
      <PageTitle en="Profile" hi="प्रोफ़ाइल" className="mb-2" />

      <StaggerList className="space-y-6">
        <StaggerItem>
          <header className={cn(card, "overflow-hidden")}>
            <div className="relative aspect-[5/3] w-full min-w-0 bg-paper-2 sm:aspect-[2/1]">
              <Image
                src="/v4-media/papaji-gentle-mobility.png"
                alt={pick("Papa ji seated for gentle mobility", "पापा जी हल्की गतिशीलता के लिए बैठे हैं")}
                fill
                priority
                sizes="(max-width: 560px) 100vw, 560px"
                className="object-cover object-top"
              />
            </div>
            <div className="space-y-1 px-5 py-5">
              <p className="font-display text-[clamp(1.5rem,5vw,1.875rem)] font-semibold leading-snug text-ink">
                {display.name}
              </p>
              <p className="font-[family-name:var(--font-mukta)] text-elder text-ink-2">
                {pick(`Age ${display.age} · ${display.city}`, `उम्र ${display.age} · ${display.city}`)}
              </p>
            </div>
          </header>
        </StaggerItem>

        <StaggerItem>
          <section className={cn(card, "divide-y divide-rule px-4 py-2")} aria-labelledby="profile-settings-heading">
            <h2 id="profile-settings-heading" className="sr-only">
              {pick("Profile settings", "प्रोफ़ाइल सेटिंग")}
            </h2>
            <LanguageRow
              pick={pick}
              label={langLabel}
              value={languageValue}
              onOpen={() => setLangOpen(true)}
            />
            <TimeRow pick={pick} time={callTime} onChange={(t) => { setCallTime(t); setStatus("idle"); }} />
            <PhysioRow pick={pick} />
            <FamilyRow
              pick={pick}
              familyName={display.familyName}
              familyCity={display.familyCity}
              phoneE164={display.familyPhone}
            />
            <VoicePaceRow pick={pick} value={voicePace} onChange={persistVoicePace} />
            <PrivacyRow pick={pick} />
          </section>
        </StaggerItem>

        {data.inviteCode ? (
          <StaggerItem>
            <section className={cn(card, "space-y-3 p-5")} aria-labelledby="family-invite-heading">
              <h2 id="family-invite-heading" className="text-elder font-semibold text-ink">
                {pick("Share with family", "परिवार के साथ जोड़ें")}
              </h2>
              <p className="text-elder text-ink-2">
                {pick(
                  "Rohit can type this code on their phone to link your account.",
                  "रोहित अपने फ़ोन पर यह कोड लिखकर खाता जोड़ सकते हैं।",
                )}
              </p>
              <p
                className="font-mono text-[clamp(2rem,8vw,2.5rem)] leading-none tracking-[0.12em] tabular-nums text-ink"
                data-testid="invite-code"
              >
                {data.inviteCode}
              </p>
            </section>
          </StaggerItem>
        ) : null}

        <StaggerItem>
          <Reveal>
            <aside className={cn(card, "border-dhoop-100 bg-dhoop-100/40 p-5")}>
              <p className="font-[family-name:var(--font-mukta)] text-elder leading-relaxed text-ink">
                {pick(
                  "Sahara is an exercise companion, not a doctor.",
                  "सहारा कसरत की साथी है, डॉक्टर नहीं।",
                )}
              </p>
              <p className="mt-2 text-caption text-ink-2" lang="en">
                Exercise companion, not a doctor · <span lang="hi">डॉक्टर नहीं</span>
              </p>
            </aside>
          </Reveal>
        </StaggerItem>
      </StaggerList>

      <LanguageSheet
        open={langOpen}
        selectedId={greetingId}
        onClose={() => setLangOpen(false)}
        onSelect={(id) => {
          setGreetingId(id);
          setStatus("idle");
        }}
        pick={pick}
      />

      <div
        className={cn(
          "fixed inset-x-0 bottom-[calc(var(--elder-nav-height,4.5rem)+env(safe-area-inset-bottom))] z-10 px-4",
          "pointer-events-none",
        )}
        aria-live="polite"
      >
        <div
          className={cn(
            "pointer-events-auto mx-auto flex max-w-[560px] flex-col gap-2 transition-opacity",
            dirty || status === "error" || toast ? "opacity-100" : "opacity-0",
          )}
        >
          {toast ? (
            <p className="rounded-btn border border-neem-700/20 bg-neem-50 px-4 py-3 text-center text-elder text-neem-700">
              <Check className="mr-2 inline size-5" aria-hidden />
              {toast}
            </p>
          ) : null}
          {saveError ? (
            <p className="rounded-btn border border-laal/30 bg-laal-50 px-4 py-3 text-center text-elder text-laal" role="alert">
              {saveError}
            </p>
          ) : null}
          {dirty ? (
            <div className="flex min-w-0 gap-2 rounded-card border border-rule bg-sheet p-2 shadow-warm">
              <p className="flex min-h-14 flex-1 items-center px-3 text-elder text-ink-2">
                {status === "saved"
                  ? pick("All changes saved", "सब सेव हो गया")
                  : pick("Unsaved changes", "बदलाव सेव नहीं हुए")}
              </p>
              <PressSpring
                type="button"
                disabled={status === "saving"}
                onClick={() => void save()}
                className="min-h-14 shrink-0 rounded-btn bg-terracotta px-5 text-elder font-semibold text-sheet disabled:opacity-60"
              >
                {status === "saving" ? pick("Saving…", "सेव हो रहा…") : pick("Save", "सेव करें")}
              </PressSpring>
              {status === "error" ? (
                <PressSpring
                  type="button"
                  onClick={() => void save()}
                  className="min-h-14 shrink-0 rounded-btn border border-rule bg-paper px-4 text-elder font-semibold text-ink"
                >
                  {pick("Retry", "फिर कोशिश")}
                </PressSpring>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}