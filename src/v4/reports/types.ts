import { z } from "zod";

export const CarePlanExerciseSchema = z.object({
  name: z.string().min(1).max(120),
  reps: z.number().int().min(1).max(100),
  sets: z.number().int().min(1).max(10).default(2),
  pacing: z.string().min(1).max(120),
  cue: z.string().min(1).max(240),
  cueHi: z.string().max(240).optional(),
});

export const CarePlanCallSlotSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(80),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:MM 24h IST time"),
  enabled: z.boolean(),
  channel: z.enum(["voice_call", "video_call"]).default("voice_call"),
});

export const CarePlanWhatsAppScheduleSchema = z.object({
  postSessionUpdate: z.boolean().default(true),
  weeklySummaryEnabled: z.boolean().default(true),
  weeklySummaryDay: z
    .enum(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"])
    .default("Sunday"),
  weeklySummaryTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:MM 24h IST time")
    .default("19:00"),
  includePhysio: z.boolean().default(true),
  preferredLanguage: z.string().min(2).max(24).default("hinglish"),
});

export const AnalyzedCarePlanSchema = z.object({
  reportTitle: z.string().min(1).max(160).default("Week-3 Knee & Mobility Care Plan"),
  clinicianName: z.string().min(1).max(120).default("Dr. Neha Mehta, MPT Ortho"),
  patientSummary: z.string().min(1).max(600),
  precautions: z.array(z.string().min(1).max(240)).min(1).max(8),
  exercises: z.array(CarePlanExerciseSchema).min(1).max(8),
  callSchedule: z.array(CarePlanCallSlotSchema).min(1).max(4),
  whatsappSchedule: CarePlanWhatsAppScheduleSchema,
});

export type CarePlanExercise = z.infer<typeof CarePlanExerciseSchema>;
export type CarePlanCallSlot = z.infer<typeof CarePlanCallSlotSchema>;
export type CarePlanWhatsAppSchedule = z.infer<typeof CarePlanWhatsAppScheduleSchema>;
export type AnalyzedCarePlan = z.infer<typeof AnalyzedCarePlanSchema>;

export interface CarePlanRecord extends AnalyzedCarePlan {
  id: string;
  source: "gemini" | "fallback";
  reportFileName?: string;
  activatedAt: string;
  updatedAt: string;
}

export const DEFAULT_WHATSAPP_SCHEDULE: CarePlanWhatsAppSchedule = {
  postSessionUpdate: true,
  weeklySummaryEnabled: true,
  weeklySummaryDay: "Sunday",
  weeklySummaryTime: "19:00",
  includePhysio: true,
  preferredLanguage: "hinglish",
};

export function formatTime12hIST(hhmm: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return hhmm;
  const h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${m} ${suffix} IST`;
}
