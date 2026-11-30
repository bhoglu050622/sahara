import type { Condition, ElderInput, Language } from "@/lib/types";

export const LANGUAGES: Language[] = ["hindi", "hinglish", "english", "bengali_hindi", "punjabi_hindi"];
export const CONDITIONS: Condition[] = [
  "knee_pain",
  "hip_fracture",
  "back_pain",
  "hand_fracture",
  "general_strength",
  "general_mobility",
];

export type FieldErrors = Partial<Record<keyof ElderInput, string>>;

/** Accepts Indian mobiles typed any common way: 98350 41267, +91-9835041267, 09835041267. */
export function normalizeIndianPhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length !== 10 || !/^[6-9]/.test(digits)) return null;
  return `+91${digits}`;
}

export function formatPhone(e164: string): string {
  const m = e164.match(/^\+91(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

export function validateElder(input: Partial<Record<keyof ElderInput, unknown>>): {
  value?: ElderInput;
  errors: FieldErrors;
} {
  const errors: FieldErrors = {};
  const str = (k: keyof ElderInput) => (typeof input[k] === "string" ? (input[k] as string).trim() : "");

  const name = str("name");
  if (name.length < 2) errors.name = "Naam likhiye · Please enter the elder's name";
  const salutation = str("salutation");
  if (!salutation) errors.salutation = "Kaise bulayein? · Choose how Sahara should address them";
  const phone = normalizeIndianPhone(str("phone"));
  if (!phone) errors.phone = "10 ankon ka mobile number · Enter a valid 10-digit Indian mobile";
  const language = str("language") as Language;
  if (!LANGUAGES.includes(language)) errors.language = "Bhasha chuniye · Choose a language";
  const callTime = str("callTime");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(callTime)) errors.callTime = "Samay chuniye · Choose a call time";
  const condition = str("condition") as Condition;
  if (!CONDITIONS.includes(condition)) errors.condition = "Takleef chuniye · Choose a condition";
  const familyWhatsapp = normalizeIndianPhone(str("familyWhatsapp"));
  if (!familyWhatsapp) errors.familyWhatsapp = "WhatsApp number sahi likhiye · Enter a valid WhatsApp number";
  const familyName = str("familyName") || "Parivar";

  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    value: {
      name,
      salutation,
      phone: phone!,
      language,
      callTime,
      condition,
      city: str("city"),
      familyName,
      familyRelation: str("familyRelation"),
      familyWhatsapp: familyWhatsapp!,
    },
  };
}
