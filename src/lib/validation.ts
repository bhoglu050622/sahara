import { z } from "zod";
import { isLocale } from "@/lib/content/locales";
import type { Condition, ElderInput, ElderLimits, Language } from "@/lib/types";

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

  const callLocaleRaw = str("callLocale");
  const callLocale = callLocaleRaw && isLocale(callLocaleRaw) ? callLocaleRaw : undefined;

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
      ...(callLocale ? { callLocale } : {}),
    },
  };
}

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;

export const elderBodySchema = z
  .object({
    name: z.string().trim().min(2),
    salutation: z.string().trim().min(1),
    phone: z.string().trim().min(1),
    language: z.enum(LANGUAGES as [Language, ...Language[]]),
    callTime: z.string().regex(timeRe),
    condition: z.enum(CONDITIONS as [Condition, ...Condition[]]),
    city: z.string().optional(),
    familyName: z.string().optional(),
    familyRelation: z.string().optional(),
    familyWhatsapp: z.string().trim().min(1),
    age: z.coerce.number().int().min(40).max(110).optional(),
    doctorLimits: z.string().optional(),
    limits: z
      .object({
        seatedOnly: z.boolean().optional(),
        noOverhead: z.boolean().optional(),
        recentSurgery: z.boolean().optional(),
        kneeReplacement: z.boolean().optional(),
        maxReps: z.coerce.number().int().min(1).max(20).optional(),
      })
      .optional(),
    whatsappOptIn: z.boolean().optional(),
    familyPhone: z.string().optional(),
    inviteCode: z.string().optional(),
  })
  .passthrough();

function mergeElderExtras(
  base: ElderInput,
  data: z.infer<typeof elderBodySchema>,
): ElderInput & { doctorLimits?: string; limits?: ElderLimits; whatsappOptIn?: boolean; age?: number } {
  return {
    ...base,
    ...(data.doctorLimits !== undefined ? { doctorLimits: data.doctorLimits } : {}),
    ...(data.limits ? { limits: data.limits as ElderLimits } : {}),
    ...(data.whatsappOptIn !== undefined ? { whatsappOptIn: data.whatsappOptIn } : {}),
    ...(data.age !== undefined ? { age: data.age } : {}),
  };
}

export function parseElderBody(input: unknown) {
  const parsed = elderBodySchema.safeParse(input);
  if (!parsed.success) {
    return { errors: { name: "Invalid form data" } as FieldErrors, value: undefined };
  }
  const validated = validateElder(parsed.data as Partial<Record<keyof ElderInput, unknown>>);
  if (!validated.value) return validated;
  return { errors: validated.errors, value: mergeElderExtras(validated.value, parsed.data) };
}

const sessionStatus = z.enum(["completed", "skipped", "rescheduled", "stopped", "no_response", "incomplete"]);
const painLevel = z.enum(["low", "medium", "high"]).nullable().optional();
const redFlagCategory = z.enum(["chest", "breath", "dizzy", "fall", "sharp_pain", "bleeding", "keypad_pain"]);

export const sessionPostSchema = z
  .object({
    status: sessionStatus,
    routine: z.enum(["gentle", "standard"]).optional(),
    painBefore: painLevel,
    painAfter: painLevel,
    exercisesDone: z.coerce.number().int().min(0).max(12).optional(),
    exercisesTotal: z.coerce.number().int().min(0).max(12).optional(),
    exercises: z.array(z.string().max(60)).max(12).optional(),
    concerns: z.array(z.string().max(300)).max(10).optional(),
    tomorrowConfirmed: z.boolean().nullable().optional(),
    keypadUsed: z.boolean().optional(),
    startedAt: z.string().optional(),
    endedAt: z.string().optional(),
    redFlag: z
      .object({
        category: redFlagCategory,
        term: z.string().max(80).optional(),
        quote: z.string().max(300).optional(),
      })
      .nullable()
      .optional(),
    transcript: z
      .array(
        z.object({
          speaker: z.enum(["elder", "system", "sahara"]).optional(),
          text: z.string().max(500),
          alt: z.string().max(500).optional(),
          at: z.coerce.number().optional(),
          via: z.enum(["voice", "typed", "tap", "keypad"]).optional(),
          confidence: z.number().min(0).max(1).optional(),
        }),
      )
      .max(600)
      .optional(),
    ledger: z
      .object({
        outcome: z.enum(["granted", "declined", "revoked"]),
        method: z.enum(["voice", "keypad"]).optional(),
        locale: z.string().max(16).optional(),
        evidence: z.array(z.string().max(120)).max(20).optional(),
        routineSummaries: z.boolean().optional(),
      })
      .optional(),
  })
  .strict();

export const onboardingFamilySchema = z.object({
  inviteCode: z.string().trim().min(4).max(32),
  name: z.string().trim().min(1).optional(),
});
