import { formatDateTimeIST } from "@/lib/dates";
import { isEnglishUi, type UiLocale } from "@/lib/i18n";
import type { Alert, LadderStep } from "@/lib/types";

export type TimelineRow = { label: string; detail: string; executedAt: string; timeIst: string };

const STEP_LABELS_EN: Record<LadderStep, string> = {
  primary_whatsapp: "T+0 · Primary WhatsApp",
  primary_voice: "T+0 · Family voice call",
  secondary_whatsapp: "T+2 · Secondary WhatsApp",
  secondary_voice: "T+2 · Secondary call",
  elder_check: "T+5 · Elder check-in call",
  welfare_hint: "T+5 · Family welfare note",
  clinician_whatsapp: "T+10 · Clinician",
};

const STEP_LABELS_HI: Record<LadderStep, string> = {
  primary_whatsapp: "तुरंत · मुख्य WhatsApp",
  primary_voice: "तुरंत · परिवार को फ़ोन कॉल",
  secondary_whatsapp: "2 मिनट बाद · दूसरा WhatsApp",
  secondary_voice: "2 मिनट बाद · दूसरी कॉल",
  elder_check: "5 मिनट बाद · बुज़ुर्ग से हालचाल कॉल",
  welfare_hint: "5 मिनट बाद · परिवार को संदेश",
  clinician_whatsapp: "10 मिनट बाद · डॉक्टर को संदेश",
};

const STEP_LABELS_HI_LATN: Record<LadderStep, string> = {
  primary_whatsapp: "Turant · mukhya WhatsApp",
  primary_voice: "Turant · parivaar ko phone call",
  secondary_whatsapp: "2 minute baad · doosra WhatsApp",
  secondary_voice: "2 minute baad · doosri call",
  elder_check: "5 minute baad · buzurg se haal-chaal call",
  welfare_hint: "5 minute baad · parivaar ko sandesh",
  clinician_whatsapp: "10 minute baad · doctor ko sandesh",
};

const STEP_LABELS_PA: Record<LadderStep, string> = {
  primary_whatsapp: "ਤੁਰੰਤ · ਮੁੱਖ WhatsApp",
  primary_voice: "ਤੁਰੰਤ · ਪਰਿਵਾਰ ਨੂੰ ਫ਼ੋਨ ਕਾਲ",
  secondary_whatsapp: "2 ਮਿੰਟ ਬਾਅਦ · ਦੂਜਾ WhatsApp",
  secondary_voice: "2 ਮਿੰਟ ਬਾਅਦ · ਦੂਜੀ ਕਾਲ",
  elder_check: "5 ਮਿੰਟ ਬਾਅਦ · ਬਜ਼ੁਰਗ ਨਾਲ ਹਾਲ-ਚਾਲ ਕਾਲ",
  welfare_hint: "5 ਮਿੰਟ ਬਾਅਦ · ਪਰਿਵਾਰ ਨੂੰ ਸੁਨੇਹਾ",
  clinician_whatsapp: "10 ਮਿੰਟ ਬਾਅਦ · ਡਾਕਟਰ ਨੂੰ ਸੁਨੇਹਾ",
};

/** Seeded family names shown in the UI script of the family's language. */
const NAME_SCRIPT: Record<string, { hi: string; pa: string }> = {
  Rohit: { hi: "रोहित", pa: "ਰੋਹਿਤ" },
  Priya: { hi: "प्रिया", pa: "ਪ੍ਰਿਆ" },
};

function localName(name: string, msgLocale: string): string {
  const m = NAME_SCRIPT[name.trim()];
  if (!m) return name;
  if (msgLocale === "hi-Latn" || msgLocale === "en-IN" || msgLocale === "en") return name.trim();
  return msgLocale === "pa" ? m.pa : m.hi;
}

function stepLabel(step: LadderStep, msgLocale: string): string {
  if (isEnglishUi(msgLocale as "en-IN") || msgLocale === "en") return STEP_LABELS_EN[step];
  if (msgLocale === "hi-Latn") return STEP_LABELS_HI_LATN[step] ?? STEP_LABELS_EN[step];
  if (msgLocale === "pa") return STEP_LABELS_PA[step] ?? STEP_LABELS_EN[step];
  return STEP_LABELS_HI[step] ?? STEP_LABELS_EN[step];
}

/** Localises seeded English ladder detail strings for family UI. */
export function localizeEscalationDetail(detail: string, msgLocale: string): string {
  const urgent = detail.match(/^Urgent alert to (.+?) \((demo inbox|sandbox)\)$/i);
  if (urgent) {
    const name = localName(urgent[1], msgLocale);
    if (msgLocale === "pa") return `${name} ਨੂੰ ਜ਼ਰੂਰੀ ਸੂਚਨਾ (ਡੈਮੋ)`;
    if (msgLocale === "hi-Latn") return `${name} ko zaroori alert (demo)`;
    if (isEnglishUi(msgLocale as "en-IN") || msgLocale === "en") return `Urgent alert to ${name} (demo)`;
    return `${name} को ज़रूरी अलर्ट (डेमो)`;
  }
  if (isEnglishUi(msgLocale as "en-IN") || msgLocale === "en") return detail;
  return detail;
}

function uiLocaleFromMsg(msgLocale: string): UiLocale {
  if (msgLocale === "en" || msgLocale === "en-IN") return "en-IN";
  if (msgLocale === "hi-Latn") return "hi-Latn";
  if (msgLocale === "pa") return "pa";
  return "hi";
}

export function buildEscalationTimelineRows(alert: Alert, msgLocale = "hi"): TimelineRow[] {
  const uiLocale = uiLocaleFromMsg(msgLocale);
  return (alert.ladder ?? [])
    .filter((e) => e.executedAt)
    .map((e) => ({
      label: stepLabel(e.step, msgLocale),
      detail: localizeEscalationDetail(e.detail, msgLocale),
      executedAt: e.executedAt!,
      timeIst: formatDateTimeIST(e.executedAt!, uiLocale),
    }));
}