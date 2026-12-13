import type { Locale } from "@/lib/content/locales";
import { isLocale } from "@/lib/content/locales";
import type { Elder } from "@/lib/types";
import { formatClock } from "@/lib/conversation/language";
import type { PainLevel, RedFlag, RedFlagCategory, SessionRecord } from "@/lib/types";
import { formatPhone } from "@/lib/validation";

export const PAIN_LABEL: Record<PainLevel, { roman: string; hi: string; en: string; score: number }> = {
  low: { roman: "kam", hi: "कम", en: "Low", score: 1 },
  medium: { roman: "thoda", hi: "थोड़ा", en: "Some", score: 2 },
  high: { roman: "bahut", hi: "बहुत", en: "High", score: 3 },
};

const PAIN_PA: Record<PainLevel, string> = { low: "ਘੱਟ", medium: "ਥੋੜ੍ਹਾ", high: "ਬਹੁਤ" };

/** Pain level in the UI language's script (en words, Hinglish roman, Gurmukhi for pa, else Devanagari). */
export function painLabelFor(level: PainLevel | string, uiLocale: string): string {
  const p = PAIN_LABEL[level as PainLevel];
  if (!p) return String(level);
  if (uiLocale === "en" || uiLocale === "en-IN") return p.en;
  if (uiLocale === "hi-Latn") return p.roman;
  if (uiLocale === "pa") return PAIN_PA[level as PainLevel];
  return p.hi;
}

const RED_FLAG_LABEL: Record<RedFlagCategory, string> = {
  chest: "seene mein dard (chest pain)",
  breath: "saans ki takleef (breathlessness)",
  dizzy: "chakkar (dizziness)",
  fall: "girne ki baat (possible fall)",
  sharp_pain: "tez dard / tees (sharp pain)",
  bleeding: "khoon (bleeding)",
  keypad_pain: "keypad par dard bataya (pain reported on keypad)",
};

const RED_FLAG_MSG: Record<RedFlagCategory, Record<"hi-Latn" | "hi" | "en-IN" | "pa", string>> = {
  chest: {
    "hi-Latn": "seene mein dard (chest pain)",
    hi: "सीने में दर्द",
    "en-IN": "Chest pain",
    pa: "ਛਾਤੀ ਵਿੱਚ ਦਰਦ",
  },
  breath: {
    "hi-Latn": "saans ki takleef (breathlessness)",
    hi: "साँस की तकलीफ़",
    "en-IN": "Breathlessness",
    pa: "ਸਾਹ ਦੀ ਤਕਲੀਫ਼",
  },
  dizzy: {
    "hi-Latn": "chakkar (dizziness)",
    hi: "चक्कर",
    "en-IN": "Dizziness",
    pa: "ਚੱਕਰ",
  },
  fall: {
    "hi-Latn": "girne ki baat (possible fall)",
    hi: "गिरने की बात",
    "en-IN": "Possible fall",
    pa: "ਡਿੱਗਣ ਦੀ ਗੱਲ",
  },
  sharp_pain: {
    "hi-Latn": "tez dard (sharp pain)",
    hi: "तेज़ दर्द",
    "en-IN": "Sharp pain",
    pa: "ਤੀਜ਼ ਦਰਦ",
  },
  bleeding: {
    "hi-Latn": "khoon (bleeding)",
    hi: "खून",
    "en-IN": "Bleeding",
    pa: "ਖੂਨ",
  },
  keypad_pain: {
    "hi-Latn": "keypad par dard bataya",
    hi: "कीपैड पर दर्द बताया",
    "en-IN": "Pain reported on keypad",
    pa: "ਕੀਪੈਡ ਤੇ ਦਰਦ ਦੱਸਿਆ",
  },
};

function msgLocaleChain(locale: string): Array<"hi-Latn" | "hi" | "en-IN" | "pa"> {
  if (locale === "pa") return ["pa", "hi", "hi-Latn", "en-IN"];
  if (locale === "en-IN" || locale === "en") return ["en-IN", "hi-Latn", "hi"];
  if (locale === "hi") return ["hi", "hi-Latn", "en-IN"];
  return ["hi-Latn", "hi", "en-IN"];
}

export function redFlagLabelFor(category: RedFlagCategory, locale: string): string {
  const chain = msgLocaleChain(locale);
  for (const loc of chain) {
    const label = RED_FLAG_MSG[category]?.[loc];
    if (label) return label;
  }
  return RED_FLAG_LABEL[category];
}

export function redFlagReason(flag: RedFlag): string {
  return RED_FLAG_LABEL[flag.category];
}

export function resolveMsgLocale(value?: string): Locale {
  if (value && isLocale(value)) return value;
  return "hi-Latn";
}

export type CodedMessage = { code: string; params?: Record<string, string> };

export function sessionSummaryCode(session: SessionRecord): CodedMessage {
  const params: Record<string, string> = {
    exercisesDone: String(session.exercisesDone),
    exercisesTotal: String(session.exercisesTotal),
  };
  if (session.painBefore) params.painBefore = session.painBefore;
  if (session.painAfter) params.painAfter = session.painAfter;
  if (session.redFlag?.category) params.redFlagCategory = session.redFlag.category;
  if (session.redFlag?.quote) params.redFlagQuote = session.redFlag.quote;
  if (session.status === "stopped" && session.redFlag) return { code: "summary.stopped.red_flag", params };
  if (session.status === "stopped") return { code: "summary.stopped.early", params };
  if (session.status === "skipped") return { code: "summary.skipped", params };
  if (session.status === "rescheduled") return { code: "summary.rescheduled", params };
  if (session.status === "no_response") return { code: "summary.no_response", params };
  if (session.routine === "gentle") return { code: "summary.completed.gentle", params };
  return { code: "summary.completed", params };
}

export function alertMessageCode(session: SessionRecord): CodedMessage | null {
  if (session.redFlag) {
    return {
      code: "alert.red_flag.tier1",
      params: { category: session.redFlag.category, quote: session.redFlag.quote },
    };
  }
  if (session.status === "stopped") return { code: "alert.stopped.early", params: {} };
  if (session.painAfter === "high") return { code: "alert.high_pain_after", params: {} };
  return null;
}

export function renderAlertMessage(coded: CodedMessage, msgLocale: string): string {
  const p = coded.params ?? {};
  const category = p.category as RedFlagCategory | undefined;
  switch (coded.code) {
    case "alert.red_flag.tier1": {
      const label = category ? redFlagLabelFor(category, msgLocale) : p.label ?? "Safety stop";
      const chain = msgLocaleChain(msgLocale);
      if (chain[0] === "en-IN") return `Safety stop: ${label}`;
      if (chain[0] === "hi-Latn") return `Safety rok: ${label}`;
      if (chain[0] === "pa") return `ਸੁਰੱਖਿਆ ਰੋਕ: ${label}`;
      if (chain[0] === "hi") return `सुरक्षा रोक: ${label}`;
      return `Safety stop: ${label}`;
    }
    case "alert.stopped.early":
      return msgLocaleChain(msgLocale)[0] === "en-IN"
        ? "Session stopped early"
        : "Session beech mein roka gaya (stopped early)";
    case "alert.high_pain_after":
      return msgLocaleChain(msgLocale)[0] === "en-IN"
        ? "High pain after the session"
        : "Session ke baad dard 'bahut' (high pain after session)";
    default:
      return p.fallback ?? coded.code;
  }
}

function painPhraseLocalized(session: SessionRecord, msgLocale: string): string | null {
  if (!session.painBefore) return null;
  const before = PAIN_LABEL[session.painBefore];
  const after = session.painAfter ? PAIN_LABEL[session.painAfter] : null;
  if (msgLocale === "en-IN") {
    if (after) return `Pain before ${before.en.toLowerCase()}, after ${after.en.toLowerCase()}.`;
    return `Started with ${before.en.toLowerCase()} pain.`;
  }
  if (after) return `Dard pehle '${before.roman}', baad mein '${after.roman}'.`;
  return `Shuru mein dard '${before.roman}' bataya.`;
}

export function renderSummaryMessage(elder: Elder, session: SessionRecord, msgLocale: string): string {
  const coded = sessionSummaryCode(session);
  const who = elder.salutation;
  const count = `${session.exercisesDone} mein se ${session.exercisesTotal} exercise`;
  const countEn = `${session.exercisesDone} of ${session.exercisesTotal} exercises`;
  const pain = painPhraseLocalized(session, msgLocale);
  const en = msgLocaleChain(msgLocale)[0] === "en-IN";

  const lines: string[] = [];
  switch (coded.code) {
    case "summary.completed":
      lines.push(en ? `${who} finished today's session. ${countEn}.` : `${who} ne aaj ka session kiya. ${count}.`);
      break;
    case "summary.completed.gentle":
      lines.push(en ? `${who} finished a gentle session. ${countEn}.` : `${who} ne aaj ka session kiya. ${count}.`);
      lines.push(
        en
          ? "Pain was higher, so today was breathing and stretching only."
          : "Dard zyada tha, isliye aaj halki saans aur stretching karayi.",
      );
      break;
    case "summary.stopped.red_flag":
      lines.push(
        en
          ? `${who}'s session stopped mid-way: ${redFlagLabelFor(session.redFlag!.category, msgLocale)}. ${countEn} done.`
          : `${who} ka session beech mein roka gaya: ${redFlagReason(session.redFlag!)}. ${count} ho payi thi.`,
      );
      break;
    case "summary.stopped.early":
      lines.push(
        en
          ? `${who} did ${countEn}, then stopped. Please check in today.`
          : `${who} ne ${count} ki, phir session roka gaya. Aaj unse ek baar baat kar lijiye.`,
      );
      break;
    case "summary.skipped":
      lines.push(
        en
          ? `${who} skipped today. Sahara will call again at ${formatClock(elder.callTime)}.`
          : `${who} ne aaj session nahi kiya ('abhi nahi' bola). Kal ${formatClock(elder.callTime)} phir call hogi.`,
      );
      break;
    case "summary.rescheduled":
      lines.push(
        en ? `${who} asked to try later. Sahara will call again in 30 minutes.` : `${who} ne kaha 'baad mein'. Sahara aadhe ghante baad phir call karegi.`,
      );
      break;
    case "summary.no_response":
      lines.push(
        session.exercisesDone > 0
          ? en
            ? `${who} did ${countEn}, then stopped answering.`
            : `${who} ne ${count} ki, phir call par jawab aana band ho gaya.`
          : en
            ? `${who} did not answer today's call.`
            : `${who} ne aaj call par jawab nahi diya.`,
      );
      lines.push(en ? "Please check how they are." : "Ek baar unka haal-chaal le lijiye.");
      break;
    default:
      break;
  }

  if (pain) lines.push(pain);
  if (session.tomorrowConfirmed === true)
    lines.push(en ? `Said yes for tomorrow at ${formatClock(elder.callTime)}.` : `Kal ${formatClock(elder.callTime)} ke liye haan bola.`);
  if (session.tomorrowConfirmed === false)
    lines.push(en ? "Wants to change tomorrow's time — please talk once." : "Kal ka samay badalna chahte hain, ek baar baat kar lijiye.");

  const extraConcerns = session.concerns.filter((c) => !c.startsWith("Shuru mein dard"));
  if (extraConcerns.length && session.status !== "no_response") {
    lines.push(en ? `Note: ${extraConcerns.join(" ")}` : `Dhyan dein: ${extraConcerns.join(" ")}`);
  }
  if (session.redFlag && session.status === "completed") {
    lines.push(
      en
        ? `Note: after the session they mentioned ${redFlagLabelFor(session.redFlag.category, msgLocale)}.`
        : `Dhyan dein: session ke baad ${redFlagReason(session.redFlag)} bataya.`,
    );
  }
  lines.push(en ? "— Sahara (exercise coach, not a doctor)" : "— Sahara (exercise coach, doctor nahi)");
  return lines.join("\n");
}

/** The daily family update, written the way a caring neighbour would text it. */
export function buildSummaryMessage(elder: Elder, s: SessionRecord): string {
  return renderSummaryMessage(elder, s, "hi-Latn");
}

export function buildUrgentAlertMessage(elder: Elder, s: SessionRecord): string | null {
  if (!s.redFlag) return null;
  return [
    `URGENT – Sahara alert for ${elder.name} (${elder.salutation})`,
    `Exercise ke dauraan ${redFlagReason(s.redFlag)} bataya: "${s.redFlag.quote}".`,
    "Session turant roka gaya aur unhe baithne ko kaha gaya.",
    `Kripya abhi unhe call karein: ${formatPhone(elder.phone)}. Zaroorat ho to 112 par call karein (emergency aur ambulance).`,
  ].join("\n");
}

export function alertDisplayReason(alert: { reason: string; code?: string; params?: Record<string, string> }, msgLocale: string): string {
  if (alert.code) return renderAlertMessage({ code: alert.code, params: alert.params }, msgLocale);
  return alert.reason;
}