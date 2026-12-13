import { z } from "zod";
import { KILL_SWITCH_IDS, PROVIDER_IDS, type ProviderId } from "@/v4/contracts";

const e164 = z.string().regex(/^\+[1-9]\d{6,14}$/);

export const adminLoginBody = z.object({
  password: z.string().min(1).max(256),
  totp: z.string().max(16).optional(),
});

export const providerIdParam = z.enum(PROVIDER_IDS);

const museFields = z.object({
  apiKey: z.string().min(8).max(512),
  agentId: z.string().min(1).max(128),
  endpoint: z.string().url().max(512),
});

const keyOnly = z.object({ apiKey: z.string().min(8).max(512) });

export const providerPutBody = z.object({
  id: providerIdParam,
  fields: z.record(z.string(), z.string()),
});

const metaWhatsappFields = z.object({ token: z.string().min(8), phoneNumberId: z.string().min(1) });
const twilioWhatsappFields = z.object({
  accountSid: z.string().regex(/^AC[0-9a-fA-F]{32}$/),
  authToken: z.string().min(16).max(128),
  fromNumber: z.string().regex(/^(whatsapp:)?\+[1-9]\d{7,14}$/),
  defaultRecipient: z.string().regex(/^\+[1-9]\d{7,14}$/).optional(),
});
/** Twilio WhatsApp wins when its fields are present; otherwise Meta Cloud API fields. */
const whatsappFields = z.union([
  twilioWhatsappFields.transform((f) => ({ providerMode: "twilio" as const, ...f })),
  metaWhatsappFields.transform((f) => ({ providerMode: "meta" as const, ...f })),
]);

export function parseProviderFields(id: ProviderId, fields: Record<string, string>) {
  switch (id) {
    case "muse":
      return museFields.parse(fields);
    case "sarvam":
    case "wispr":
    case "gemini":
      return keyOnly.parse(fields);
    case "exotel":
      return z
        .object({
          apiKey: z.string().min(1),
          apiToken: z.string().min(1),
          sid: z.string().min(1),
          callerId: z.string().optional(),
        })
        .parse(fields);
    case "vobiz":
      return z
        .object({
          authId: z.string().regex(/^[A-Z]{2}_[A-Z0-9]{4,32}$/),
          authToken: z.string().min(16).max(256),
          fromNumber: e164.optional(),
          endpoint: z.string().url().optional(),
        })
        .parse(fields);
    case "whatsapp":
      return whatsappFields.parse(fields);
    default:
      return keyOnly.parse(fields);
  }
}

export const providerTestBody = z.object({ id: providerIdParam });

export const settingsPutBody = z.object({
  mode: z.enum(["demo", "live"]).optional(),
  providerModes: z.partialRecord(providerIdParam, z.enum(["demo", "live"])).optional(),
  killSwitches: z.partialRecord(z.enum(KILL_SWITCH_IDS), z.boolean()).optional(),
  allowedPhones: z.array(e164).optional(),
  spendCaps: z
    .partialRecord(providerIdParam, z.object({ dailyUnits: z.number().int().min(0).max(1_000_000) }))
    .optional(),
});

const v4EventType = z.enum([
  "call.ringing",
  "call.answered",
  "call.step",
  "call.dtmf",
  "call.stop9",
  "call.calm_checkin",
  "call.ended",
  "video.session_started",
  "video.rep",
  "video.breath",
  "video.stop9",
  "video.posture_cue",
  "video.ended",
  "pain.reported",
  "alert.raised",
  "guardrail.audit",
  "whatsapp.queued",
  "whatsapp.sent",
  "mode.changed",
  "killswitch.changed",
  "provider.updated",
  "demo.reset",
]);

export const v4EventInputBody = z.object({
  type: v4EventType,
  source: z.enum(["audio_call", "video_call", "admin", "system"]),
  elderId: z.string().min(1).max(64),
  demo: z.boolean().optional(),
  payload: z.record(z.string(), z.unknown()).default({}),
});