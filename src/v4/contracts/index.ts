/**
 * Sahara v4 shared contracts. Created on main BEFORE the 3 tracks branched.
 * DO NOT EDIT in a track worktree (all tracks import it). If a change is
 * genuinely needed, append a request to docs/v4/STATE.md "Contract change requests".
 */

/* ---------- Demo cast & single source of truth for demo metrics ---------- */
export const CAST = {
  elder: {
    id: "papaji",
    salutation: { en: "Papa ji", hi: "पापा जी", pa: "ਪਾਪਾ ਜੀ" },
    age: 72,
    city: "Ludhiana",
    condition: "Recovering after knee surgery",
    phone: "Keypad phone (₹1,200)",
    callTime: "07:30",
  },
  son: {
    id: "rohit",
    name: { en: "Rohit", hi: "रोहित", pa: "ਰੋਹਿਤ" },
    city: "Bengaluru",
    relation: "son",
  },
  physio: {
    id: "dr-neha-mehta",
    name: { en: "Dr. Neha Mehta", hi: "डॉ. नेहा मेहता", pa: "ਡਾ. ਨੇਹਾ ਮਹਿਤਾ" },
    role: "Physiotherapist",
  },
} as const;

/** 14-day recovery series, oldest first (index 13 = today). minutes = 0 means missed. */
export const RECOVERY_14D: ReadonlyArray<{ dayOffset: number; minutes: number; pain: number | null; completed: boolean }> = [
  { dayOffset: -13, minutes: 6, pain: 3, completed: true },
  { dayOffset: -12, minutes: 0, pain: null, completed: false },
  { dayOffset: -11, minutes: 7, pain: 3, completed: true },
  { dayOffset: -10, minutes: 7, pain: 3, completed: true },
  { dayOffset: -9, minutes: 0, pain: null, completed: false },
  { dayOffset: -8, minutes: 8, pain: 2, completed: true },
  { dayOffset: -7, minutes: 8, pain: 2, completed: true },
  // last 7 days: 6 of 7 completed, 54 minutes total
  { dayOffset: -6, minutes: 8, pain: 2, completed: true },
  { dayOffset: -5, minutes: 9, pain: 2, completed: true },
  { dayOffset: -4, minutes: 0, pain: null, completed: false },
  { dayOffset: -3, minutes: 9, pain: 2, completed: true },
  { dayOffset: -2, minutes: 9, pain: 1, completed: true },
  { dayOffset: -1, minutes: 9, pain: 1, completed: true },
  { dayOffset: 0, minutes: 10, pain: 1, completed: true },
];

export const WEEK_METRICS = {
  morningsCompleted: 6,
  morningsTotal: 7,
  minutesThisWeek: 54,
  todayMinutes: 10,
  todayPain: 1,
} as const;

export const WHATSAPP_MORNING_DONE = {
  en: "Papa ji finished 10 minutes of gentle knee mobility today. Pain: 1/5. Felt steady.",
  hi: "पापा जी ने आज 10 मिनट घुटने की हल्की कसरत पूरी की। दर्द: 1/5. ठीक महसूस किया।",
} as const;

/* ---------- Safety constants ---------- */
export const STOP_KEY = "9";
export const STOP_BUDGET_MS = 300;
export const PAIN_HALT_THRESHOLD = 4; // pain >= 4 halts the session and alerts family + clinician
export const CALM_CHECKIN_SECONDS = 30;

/* ---------- Modes & providers ---------- */
export type Mode = "demo" | "live";
export const PROVIDER_IDS = ["sarvam", "wispr", "muse", "exotel", "vobiz", "gemini", "whatsapp"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];
export const KILL_SWITCH_IDS = ["calls", "tts", "video", "whatsapp"] as const;
export type KillSwitchId = (typeof KILL_SWITCH_IDS)[number];

export interface MuseConfig { apiKey: string; agentId: string; endpoint: string }
export interface WhatsAppConfig {
  providerMode?: "meta" | "twilio";
  token?: string;
  phoneNumberId?: string;
  accountSid?: string;
  authToken?: string;
  fromNumber?: string;
  defaultRecipient?: string;
}
export interface ProviderConfigMap {
  sarvam: { apiKey: string };
  wispr: { apiKey: string };
  muse: MuseConfig;
  exotel: { apiKey: string; apiToken: string; sid: string; callerId?: string };
  /** Vobiz REST: X-Auth-ID + X-Auth-Token headers. fromNumber is the caller DID (E.164). */
  vobiz: { authId: string; authToken: string; fromNumber?: string; endpoint?: string };
  gemini: { apiKey: string };
  /**
   * Meta Cloud API (token + phoneNumberId) OR Twilio WhatsApp (accountSid + authToken + fromNumber,
   * e.g. the free Sandbox sender whatsapp:+14155238886). defaultRecipient is an optional E.164 demo recipient.
   */
  whatsapp: WhatsAppConfig;
}

/** What the browser may see about a provider. Never contains secrets. */
export interface ProviderPublicStatus {
  id: ProviderId;
  configured: boolean;
  last4: string | null;
  mode: Mode;
  updatedAt: string | null;
  /** Non-secret, masked fields safe to show in /admin (never tokens). */
  publicFields?: Record<string, string>;
}

export interface ModeStatus {
  mode: Mode; // global
  providers: Record<ProviderId, Mode>;
  killSwitches: Record<KillSwitchId, boolean>; // true = killed
}

/* ---------- Real-time events (SSE /api/v4/stream) ---------- */
export type V4EventType =
  | "call.ringing" | "call.answered" | "call.step" | "call.dtmf" | "call.stop9" | "call.calm_checkin" | "call.ended"
  | "video.session_started" | "video.rep" | "video.breath" | "video.stop9" | "video.posture_cue" | "video.ended"
  | "pain.reported" | "alert.raised"
  | "guardrail.audit"
  | "whatsapp.queued" | "whatsapp.sent"
  | "mode.changed" | "killswitch.changed" | "provider.updated" | "demo.reset";

export type V4Source = "audio_call" | "video_call" | "admin" | "system";

export interface V4Event<T = Record<string, unknown>> {
  id: string;           // filled by publishEvent
  ts: string;           // ISO, filled by publishEvent
  type: V4EventType;
  source: V4Source;
  elderId: string;      // CAST.elder.id for demo
  demo: boolean;        // filled by publishEvent from current mode if omitted
  payload: T;           // NEVER contains secrets
}
export type V4EventInput<T = Record<string, unknown>> = Omit<V4Event<T>, "id" | "ts" | "demo"> & { demo?: boolean };

/** Payload shapes for the most-used events. */
export interface Stop9Payload { latencyMs: number; channel: "dtmf" | "keyboard" | "button" | "voice"; sessionId: string }
export interface PainPayload { score: 1 | 2 | 3 | 4 | 5; halted: boolean; sessionId: string }
export interface WhatsAppPayload { to: "rohit" | "dr-neha-mehta"; text: string; waLink?: string }

/* ---------- API paths ---------- */
export const API = {
  stream: "/api/v4/stream",
  mode: "/api/v4/mode",
  events: "/api/v4/events",            // POST: client-originated events (Zod-validated, origin-checked)
  videoSession: "/api/v4/video/session", // POST
  adminLogin: "/api/admin/login",
  adminLogout: "/api/admin/logout",
  adminSession: "/api/admin/session",
  adminProviders: "/api/admin/providers",
  adminProviderTest: "/api/admin/providers/test",
  adminSettings: "/api/admin/settings",
  adminReset: "/api/admin/reset",
} as const;
export const CSRF_HEADER = "x-sahara-csrf";
export const CSRF_COOKIE = "sahara_csrf";
export const ADMIN_SESSION_COOKIE = "sahara_admin";

/* ---------- Video broker contract ---------- */
export type VideoLang = "hi" | "pa" | "en";
export interface VideoSessionRequest { lang: VideoLang; elderId?: string }
export type VideoSessionResponse =
  | { mode: "live"; sessionId: string; embedUrl: string; token: string; expiresAt: string }
  | { mode: "demo"; sessionId: string; reason: "not_configured" | "demo_mode" | "kill_switch" | "spend_cap" | "provider_error" };

/* ---------- Media ---------- */
export const V4_MEDIA = {
  heroVeranda: { src: "/v4-media/hero-papaji-veranda.png", w: 1280, h: 720, alt: "Papa ji on his veranda in morning light, listening to a call on his keypad phone" },
  mobility: { src: "/v4-media/papaji-gentle-mobility.png", w: 1152, h: 864, alt: "Papa ji seated on a wooden chair at home, doing a gentle knee movement" },
  rohit: { src: "/v4-media/rohit-bengaluru-whatsapp.png", w: 1152, h: 864, alt: "Rohit in his Bengaluru flat with chai, smiling at an update on his phone" },
  physio: { src: "/v4-media/video-companion-physio.png", w: 864, h: 1152, alt: "A physiotherapist speaking warmly on a video call" },
  heroMotion: { src: "/v4-media/hero-papaji-motion.mp4", poster: "/v4-media/hero-papaji-motion-poster.jpg", w: 1280, h: 720, alt: "Papa ji taking his morning call on the veranda" },
  companionIdle: { src: "/v4-media/companion-idle.mp4", poster: "/v4-media/companion-poster.jpg" },
  companionSpeaking: { src: "/v4-media/companion-speaking.mp4", poster: "/v4-media/companion-poster.jpg" },
  illustrativeLabel: { en: "Illustrative image (AI-generated)", hi: "प्रतीकात्मक चित्र (AI से बना)" },
} as const;
export const CAMERA_PRIVACY_LABEL = { en: "Short frames go to Gemini during the call — nothing is saved.", hi: "कॉल के दौरान छोटी तस्वीरें Gemini को जाती हैं — कुछ भी सेव नहीं होता।", pa: "ਕਾਲ ਦੌਰਾਨ ਛੋਟੀਆਂ ਤਸਵੀਰਾਂ Gemini ਨੂੰ ਜਾਂਦੀਆਂ ਹਨ — ਕੁਝ ਵੀ ਸੇਵ ਨਹੀਂ ਹੁੰਦਾ।" } as const;
