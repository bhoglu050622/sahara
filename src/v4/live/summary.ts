import "server-only";
import { getProviderConfig } from "@/v4/runtime/providers";
import { sendTwilioWhatsApp, resolveTwilioWhatsAppCreds, type TwilioSendResult } from "@/lib/server/whatsapp/twilio";
import { WHATSAPP_FOOTER } from "@/lib/server/whatsapp/templates";
import { isPhoneOnLiveAllowlist } from "@/v4/server/allowlist";
import { COACH_TEXT_MODEL, COACH_TEXT_THINKING } from "./config";
import { normalizeLocale, type TtsLocale } from "./lang";
import { detectTurnLanguage } from "./language-track";
import { languageMeta, toSarvamCode, type SarvamLangCode } from "./languages";
import type { PainLevel } from "./tools";

export type TranscriptLine = { who: "papa" | "sahara"; text: string };
export type AlertReason = "stop9" | "pain_bahut" | "red_flag";

export type LiveSessionReport = {
  sessionId: string;
  kind: "summary" | "alert";
  lang?: string;
  /** Languages Papa ji used this session, in order (from the live coach's per-turn detection). */
  languages?: string[];
  transcript: TranscriptLine[];
  reps: number;
  target: number;
  pains: { level: PainLevel; where?: string }[];
  stops: number;
  minutes?: number;
  alertReason?: AlertReason;
  at?: string;
};

const ELDER = "Papa ji";
const FAMILY = "Rohit";

function istTime(at?: string): string {
  const d = at ? new Date(at) : new Date();
  return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(d) + " IST";
}

function painPhrase(p: LiveSessionReport["pains"]): string {
  if (!p.length) return "no pain reported";
  const worst = p.some((x) => x.level === "bahut") ? "bahut" : p.some((x) => x.level === "thoda") ? "thoda" : "kam";
  const where = p.find((x) => x.where)?.where;
  return worst + " pain" + (where ? " (" + where + ")" : "");
}

/** Languages Papa ji spoke this session, first-used first: explicit report list + per-turn detection of his lines. */
export function languagesUsed(r: Pick<LiveSessionReport, "languages" | "transcript" | "lang">): SarvamLangCode[] {
  const out: SarvamLangCode[] = [];
  const add = (c: SarvamLangCode | null) => {
    if (c && !out.includes(c)) out.push(c);
  };
  for (const l of r.languages ?? []) add(toSarvamCode(l));
  let prev: SarvamLangCode | null = null;
  for (const line of r.transcript) {
    if (line.who !== "papa") continue;
    prev = detectTurnLanguage(line.text, prev);
    add(prev);
  }
  if (!out.length) add(toSarvamCode(r.lang));
  return out;
}

/** "Hindi", "Tamil aur Hindi", "Tamil, Telugu and English" — Rohit reads Hindi/English, so names stay in Latin. */
function languageList(codes: SarvamLangCode[], and: string): string {
  const names = codes.map((c) => languageMeta(c)?.english ?? c);
  return names.length <= 1 ? (names[0] ?? "") : names.slice(0, -1).join(", ") + " " + and + " " + names[names.length - 1];
}

/** Deterministic family update — used when Gemini is offline or slow. */
export function templateSummary(r: LiveSessionReport): string {
  const loc = normalizeLocale(r.lang) ?? "hi";
  const mins = r.minutes ? r.minutes + " min" : "today";
  const used = languagesUsed(r);
  const multi = used.length > 1 || (used.length === 1 && used[0] !== "hi-IN" && used[0] !== "en-IN");
  const lines =
    loc === "en-IN"
      ? [
          FAMILY + ", " + ELDER + " finished his Sahara session (" + mins + ").",
          "Arm raises: " + r.reps + "/" + r.target + " · " + painPhrase(r.pains) + (r.stops ? " · paused " + r.stops + "x" : "") + ".",
          ...(multi ? ["He spoke in " + languageList(used, "and") + "."] : []),
        ]
      : [
          FAMILY + ", " + ELDER + " ne aaj Sahara ke saath kasrat ki (" + mins + ").",
          "Arm raises: " + r.reps + "/" + r.target + " · " + painPhrase(r.pains) + (r.stops ? " · " + r.stops + " baar ruke" : "") + ".",
          "पापा जी ने आज " + r.reps + " बार हाथ उठाए।",
          ...(multi ? ["Papa ji ne " + languageList(used, "aur") + " mein baat ki."] : []),
        ];
  return [...lines, WHATSAPP_FOOTER].join("\n");
}

/** Immediate safety alert — always deterministic (zero model latency). */
export function templateAlert(r: LiveSessionReport): string {
  const when = istTime(r.at);
  const what =
    r.alertReason === "pain_bahut"
      ? ELDER + " said he has a lot of pain (bahut dard)" + (r.pains.find((p) => p.where)?.where ? " in the " + r.pains.find((p) => p.where)!.where : "")
      : r.alertReason === "red_flag"
        ? ELDER + " mentioned a warning sign during his session"
        : ELDER + " pressed STOP (9) / said ruko";
  return [
    "Sahara alert · " + when,
    what + ". Sahara has stopped the exercise and asked him to sit and rest.",
    "Please call him now. If he has chest pain or trouble breathing, call 112.",
    WHATSAPP_FOOTER,
  ].join("\n");
}

export type ComposeDeps = { apiKey?: string | null; fetch?: typeof fetch; timeoutMs?: number };

/** Warm family summary from the real transcript via Gemini Flash-Lite; template fallback on timeout/offline. */
export async function composeFamilyMessage(
  r: LiveSessionReport,
  deps: ComposeDeps = {},
): Promise<{ text: string; source: "gemini" | "template"; locale: TtsLocale }> {
  const locale = normalizeLocale(r.lang) ?? "hi";
  const used = languagesUsed(r);
  if (r.kind === "alert") return { text: templateAlert(r), source: "template", locale };
  const apiKey = deps.apiKey === undefined ? (await getProviderConfig("gemini"))?.apiKey : deps.apiKey;
  if (!apiKey) return { text: templateSummary(r), source: "template", locale };
  const transcript = r.transcript
    .slice(-30)
    .map((l) => (l.who === "papa" ? "Papa ji: " : "Sahara: ") + l.text.slice(0, 200))
    .join("\n");
  const prompt = [
    "Write a WhatsApp update for Rohit Prasad (Bengaluru) about his father Papa ji's (72, Indore) exercise video call with Sahara.",
    "Facts: arm raises " + r.reps + "/" + r.target + "; pain: " + painPhrase(r.pains) + "; stops: " + r.stops + (r.minutes ? "; duration " + r.minutes + " min" : "") + ".",
    "Languages Papa ji used (in order): " + (used.map((c) => languageMeta(c)?.english ?? c).join(", ") || locale) + ".",
    "Rohit reads Hindi and English: write in warm Hinglish (Roman Hindi + simple English), or plain English if Papa ji spoke only English.",
    "If Papa ji used any language other than Hindi/English, or switched languages, say which languages he spoke (e.g. 'Papa ji ne Tamil aur Hindi mein baat ki'). Translate any quote from him into Hinglish.",
    "Max 3 short lines, no emojis, no medical advice, no diagnosis. Mention one specific nice moment from the transcript if any.",
    "Transcript:\n" + (transcript || "(no transcript)"),
  ].join("\n");
  try {
    const res = await (deps.fetch ?? fetch)(
      "https://generativelanguage.googleapis.com/v1beta/models/" + COACH_TEXT_MODEL + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        signal: AbortSignal.timeout(deps.timeoutMs ?? 2_500),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 220, thinkingConfig: COACH_TEXT_THINKING },
        }),
      },
    );
    if (!res.ok) throw new Error("http");
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!text || text.length > 900) throw new Error("empty");
    return { text: text + "\n" + WHATSAPP_FOOTER, source: "gemini", locale };
  } catch {
    return { text: templateSummary(r), source: "template", locale };
  }
}

export type SendDecision = { send: boolean; reason: string; to?: string };

/**
 * Live sends need ALL of: SAHARA_FAMILY_WHATSAPP=live, SAHARA_MODE=live, a recipient
 * (SAHARA_FAMILY_WHATSAPP_TO or the Twilio default recipient) on the live allow-list.
 * Anything else is a dry run that returns the preview only.
 */
export function familySendDecision(
  env: Record<string, string | undefined> = process.env,
  allowed: (e164: string) => boolean = isPhoneOnLiveAllowlist,
  defaultRecipient: string | undefined = resolveTwilioWhatsAppCreds()?.defaultRecipient,
): SendDecision {
  if (env.SAHARA_FAMILY_WHATSAPP?.trim() !== "live") return { send: false, reason: "dry_run" };
  if (env.SAHARA_MODE?.trim() !== "live") return { send: false, reason: "not_live_mode" };
  const to = env.SAHARA_FAMILY_WHATSAPP_TO?.trim() || defaultRecipient;
  if (!to) return { send: false, reason: "no_recipient" };
  if (!allowed(to)) return { send: false, reason: "not_allowlisted" };
  return { send: true, reason: "live", to };
}

export type DeliveryResult = {
  kind: LiveSessionReport["kind"];
  text: string;
  source: "gemini" | "template";
  sent: boolean;
  reason: string;
  providerMessageId?: string;
  error?: string;
};

export async function deliverFamilyUpdate(
  r: LiveSessionReport,
  deps: ComposeDeps & { decide?: () => SendDecision; send?: (to: string, body: string) => Promise<TwilioSendResult> } = {},
): Promise<DeliveryResult> {
  const msg = await composeFamilyMessage(r, deps);
  const decision = (deps.decide ?? familySendDecision)();
  if (!decision.send || !decision.to) return { kind: r.kind, text: msg.text, source: msg.source, sent: false, reason: decision.reason };
  const out = await (deps.send ?? ((to, body) => sendTwilioWhatsApp(to, body)))(decision.to, msg.text);
  return {
    kind: r.kind,
    text: msg.text,
    source: msg.source,
    sent: out.ok,
    reason: out.ok ? "sent" : "send_failed",
    providerMessageId: out.providerMessageId,
    error: out.ok ? undefined : out.error?.replace(/AC[0-9a-f]{32}/gi, "AC…"),
  };
}

/* one alert per session per 60 s, one summary per session (in-memory; resets on restart) */
const lastAlert = new Map<string, number>();
const summarised = new Set<string>();

export function allowDelivery(r: Pick<LiveSessionReport, "sessionId" | "kind">, now = Date.now()): boolean {
  if (r.kind === "summary") {
    if (summarised.has(r.sessionId)) return false;
    summarised.add(r.sessionId);
    return true;
  }
  const prev = lastAlert.get(r.sessionId);
  if (prev && now - prev < 60_000) return false;
  lastAlert.set(r.sessionId, now);
  return true;
}
