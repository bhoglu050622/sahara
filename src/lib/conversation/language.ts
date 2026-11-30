import type { Language } from "@/lib/types";
import { COUNT_WORDS, type Bilingual } from "./exercises";

export const LANGUAGE_LABELS: Record<Language, { hi: string; en: string }> = {
  hindi: { hi: "हिंदी", en: "Hindi" },
  hinglish: { hi: "हिंग्लिश", en: "Hinglish" },
  english: { hi: "अंग्रेज़ी", en: "English" },
  bengali_hindi: { hi: "बांग्ला-हिंदी", en: "Bengali-Hindi" },
  punjabi_hindi: { hi: "पंजाबी-हिंदी", en: "Punjabi-Hindi" },
};

export const SALUTATIONS: Bilingual[] = [
  { roman: "Taya ji", deva: "ताया जी" },
  { roman: "Mama ji", deva: "मामा जी" },
  { roman: "Papa", deva: "पापा" },
  { roman: "Mummy", deva: "मम्मी" },
  { roman: "Dadi ji", deva: "दादी जी" },
  { roman: "Dada ji", deva: "दादा जी" },
  { roman: "Nana ji", deva: "नाना जी" },
  { roman: "Nani ji", deva: "नानी जी" },
  { roman: "Chacha ji", deva: "चाचा जी" },
  { roman: "Bua ji", deva: "बुआ जी" },
  { roman: "Amma", deva: "अम्मा" },
  { roman: "Baba", deva: "बाबा" },
];

export function salutationDeva(roman: string): string {
  const hit = SALUTATIONS.find((s) => s.roman.toLowerCase() === roman.trim().toLowerCase());
  return hit ? hit.deva : roman;
}

const HOURS: Bilingual[] = [
  { roman: "barah", deva: "बारह" },
  ...COUNT_WORDS.slice(0, 11).map((w) => ({ roman: w.roman.toLowerCase(), deva: w.deva })),
];

/** "07:30" -> "saade saat baje" / "साढ़े सात बजे", the way people say times in Hindi. */
export function spokenTime(hhmm: string): Bilingual {
  const [hRaw, mRaw] = hhmm.split(":").map((n) => parseInt(n, 10));
  const h = Number.isFinite(hRaw) ? hRaw : 7;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const h12 = h % 12;
  const next12 = (h + 1) % 12;
  const hour = HOURS[h12];
  const nextHour = HOURS[next12];
  if (m === 0) return { roman: `${hour.roman} baje`, deva: `${hour.deva} बजे` };
  if (m === 30) {
    if (h12 === 1) return { roman: "dedh baje", deva: "डेढ़ बजे" };
    if (h12 === 2) return { roman: "dhaai baje", deva: "ढाई बजे" };
    return { roman: `saade ${hour.roman} baje`, deva: `साढ़े ${hour.deva} बजे` };
  }
  if (m === 15) return { roman: `sava ${hour.roman} baje`, deva: `सवा ${hour.deva} बजे` };
  if (m === 45) return { roman: `paune ${nextHour.roman} baje`, deva: `पौने ${nextHour.deva} बजे` };
  return { roman: `${hour.roman} baj kar ${m} minute`, deva: `${hour.deva} बजकर ${m} मिनट` };
}

export function greetingFor(language: Language): Bilingual {
  switch (language) {
    case "bengali_hindi":
      return { roman: "Nomoshkar", deva: "नमस्कार" };
    case "punjabi_hindi":
      return { roman: "Sat Sri Akal", deva: "सत श्री अकाल" };
    default:
      return { roman: "Namaste", deva: "नमस्ते" };
  }
}

export function praiseFor(language: Language): Bilingual {
  switch (language) {
    case "bengali_hindi":
      return { roman: "Khub bhalo", deva: "खूब भालो" };
    case "punjabi_hindi":
      return { roman: "Bahut vadhiya", deva: "बहुत वधिया" };
    default:
      return { roman: "Bahut badhiya", deva: "बहुत बढ़िया" };
  }
}

/** Hinglish is spoken from the Roman text; the Hindi variants from Devanagari for a natural hi-IN voice. */
export function speakText(line: Bilingual, language: Language): string {
  if (language === "hinglish" || language === "english") return line.roman;
  return line.deva;
}

export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  if (!Number.isFinite(h)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m || 0).padStart(2, "0")} ${suffix}`;
}
