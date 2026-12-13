import { fillPrompt, loadPromptPack } from "./index";
import type { Locale } from "./locales";

export function haltAlertLines(locale: Locale): {
  stopNow: { display: string; spoken: string };
  stopRest: { display: string; spoken: string };
} {
  const pack = loadPromptPack(locale);
  return {
    stopNow: fillPrompt(pack["alert.stop_now"], {}),
    stopRest: fillPrompt(pack["alert.stop_rest"], {}),
  };
}

export type StopOverlayCopy = {
  youSaid: { display: string; spoken: string };
  call112: { display: string; spoken: string };
  callFamily: { display: string; spoken: string };
  endCall: { display: string; spoken: string };
};

const FAMILY_FALLBACK: Partial<Record<Locale, string>> = {
  hi: "परिवार",
  ur: "خاندان",
  as: "পৰিয়াল",
  pa: "ਪਰਿਵਾਰ",
  bn: "পরিবার",
  mr: "कुटुंब",
  te: "కుటుంబం",
  ta: "குடும்பம்",
  gu: "પરિવાર",
  kn: "ಕುಟುಂಬ",
  ml: "കുടുംബം",
  or: "ପରିବାର",
};

/** STOP overlay buttons and quote label — from the call locale pack, not UI i18n. */
export function stopCoachFooter(locale: Locale): string {
  const fallback: Partial<Record<Locale, string>> = {
    hi: "कसरत कोच · डॉक्टर नहीं",
    pa: "ਕਸਰਤ ਕੋਚ · ਡਾਕਟਰ ਨਹੀਂ",
    "en-IN": "Exercise coach, not a doctor",
    "hi-Latn": "Exercise coach, doctor nahi",
  };
  return fallback[locale] ?? fallback.hi!;
}

export function stopFamilyAlertStatus(
  locale: Locale,
  state: "sending" | "sent",
  params: { familyName: string; time?: string },
): string {
  const name = params.familyName;
  const time = params.time ? ` · ${params.time}` : "";
  if (locale === "pa") {
    return state === "sending"
      ? `${name} ਨੂੰ ਜ਼ਰੂਰੀ ਸੁਨੇਹਾ ਭੇਜ ਰਹੇ ਹਾਂ…`
      : `${name} ਨੂੰ ਜ਼ਰੂਰੀ ਸੁਨੇਹਾ ਭੇਜ ਦਿੱਤਾ${time}`;
  }
  if (locale === "en-IN") {
    return state === "sending"
      ? `Sending urgent WhatsApp to ${name}…`
      : `Urgent WhatsApp sent to ${name}${time}`;
  }
  return state === "sending"
    ? `${name} को ज़रूरी WhatsApp भेज रहे हैं…`
    : `${name} को ज़रूरी WhatsApp भेज दिया${time}`;
}

export function stopOverlayCopy(locale: Locale, params: { familyName?: string }): StopOverlayCopy {
  const pack = loadPromptPack(locale);
  const name = params.familyName?.trim() || FAMILY_FALLBACK[locale] || "family";
  const p = { name };
  return {
    youSaid: fillPrompt(pack["ui.stop.you_said"], {}),
    call112: fillPrompt(pack["ui.stop.call_112"], {}),
    callFamily: fillPrompt(pack["ui.stop.call_family"], p),
    endCall: fillPrompt(pack["ui.stop.end_call"], {}),
  };
}