import type { ElderExt, SetupPayload } from "@/v3/contracts";
import type { Elder as LegacyElder } from "@/lib/types";

export function parseSetupTime12h(raw: string): string {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) throw new Error("Invalid time");
  let h = Number(m[1]);
  const min = m[2];
  const ap = m[3].toUpperCase();
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${min}`;
}

export function normalizePhone10(digits: string): string {
  const d = digits.replace(/\D/g, "");
  if (d.length !== 10) throw new Error("Phone must be 10 digits");
  return `+91${d}`;
}

export function mapSetupToElder(payload: SetupPayload, elderId: string): { elder: LegacyElder; ext: ElderExt } {
  const gentle = payload.q_heart === "yes" || payload.q_fall === "yes";
  const seatedOnly = gentle || payload.q_joint === "yes";
  const doctorLimits = [
    payload.q_avoid,
    seatedOnly ? "Prefer seated moves" : undefined,
    payload.q_joint === "yes" ? "No overhead reach" : undefined,
  ]
    .filter(Boolean)
    .join("; ");

  const elder: LegacyElder = {
    id: elderId,
    name: payload.callname,
    salutation: payload.callname,
    familyName: payload.yname,
    familyWhatsapp: normalizePhone10(payload.ywa),
    language: payload.lang === "en" ? "english" : payload.lang === "pa" ? "punjabi_hindi" : "hindi",
    callLocale: payload.lang === "en" ? "en-IN" : payload.lang === "pa" ? "pa" : "hi",
    doctorLimits: doctorLimits || undefined,
    limits: {
      seatedOnly,
      noOverhead: payload.q_joint === "yes",
      recentSurgery: false,
      kneeReplacement: payload.program === "physio",
      maxReps: gentle ? 8 : 12,
    },
    callTime: parseSetupTime12h(payload.time),
    phone: normalizePhone10(payload.pphone),
    city: payload.city ?? "Bengaluru",
    familyRelation: payload.rel ?? "family",
    updatedAt: new Date().toISOString(),
    condition: payload.program === "physio" ? "knee_pain" : "general_mobility",
    whatsappOptIn: true,
  };

  const ext: ElderExt = {
    elderId,
    phoneType: payload.ptype,
    callLang: payload.lang,
    callTime: parseSetupTime12h(payload.time),
    callDays: payload.days,
    city: payload.city,
    screening: {
      heart: payload.q_heart === "yes",
      fall: payload.q_fall === "yes",
      joint: payload.q_joint === "yes",
      avoid: payload.q_avoid,
    },
    observes: [],
    medicines: [],
  };

  return { elder, ext };
}