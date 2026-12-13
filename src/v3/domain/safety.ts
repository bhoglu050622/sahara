import { detectRedFlag, detectStopUtterance } from "@/lib/conversation/safety/detect";
import type { CallLang } from "@/v3/contracts";
import type { ClassifySpeech, RedFlag } from "@/v3/contracts/ports";

function toLocale(lang: CallLang): "hi" | "pa" | "en-IN" {
  if (lang === "pa") return "pa";
  if (lang === "en") return "en-IN";
  return "hi";
}

const PLAIN_STOP = new Set([
  "ruko",
  "ruk",
  "bas",
  "रुको",
  "ਰੁਕੋ",
  "ਰੁਕ",
  "रुकिए",
  "रुक",
]);

function normalizeStopOnly(text: string): string {
  return text.trim().toLowerCase().replace(/[.!?।॥]/g, "");
}

function isPlainStop(text: string): boolean {
  const n = normalizeStopOnly(text);
  if (PLAIN_STOP.has(n)) return true;
  if (/^रुको$/.test(text.trim())) return true;
  if (/^ਰੁਕੋ$/.test(text.trim())) return true;
  return false;
}

function redFlagToPort(flag: import("@/lib/types").RedFlag): RedFlag {
  const labels: Record<string, { en: string; hi: string; pa?: string }> = {
    chest: { en: "chest pain", hi: "seene mein dard", pa: "chhaati vich dard" },
    breath: { en: "breathlessness", hi: "saans ki takleef", pa: "saah di takleef" },
    dizzy: { en: "dizziness", hi: "chakkar", pa: "chakkar" },
    fall: { en: "fall", hi: "girna", pa: "girna" },
    sharp_pain: { en: "sharp pain", hi: "tez dard", pa: "tez dard" },
    bleeding: { en: "bleeding", hi: "khoon", pa: "khoon" },
    keypad_pain: { en: "pain", hi: "dard", pa: "dard" },
  };
  const label = labels[flag.category] ?? { en: flag.term, hi: flag.term };
  return { key: flag.category, label };
}

export const classifySpeech: ClassifySpeech = (text, lang) => {
  if (isPlainStop(text)) {
    return { stop: true };
  }

  const locale = toLocale(lang);
  const red = detectRedFlag(text, { includeSharpPain: true }, locale);
  if (red) {
    return { stop: true, redFlag: redFlagToPort(red) };
  }

  if (detectStopUtterance(text)) {
    return { stop: true };
  }

  return { stop: false };
};