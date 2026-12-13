/** Pure safety state machine for Judge Voice Sandbox (browser + Vitest). */

export const CALM_CHECK_SECONDS = 30;

/** @typedef {'idle' | 'exercising' | 'paused_calm_check' | 'rescheduled' | 'language_switch'} SandboxStateId */

/** @typedef {'none' | 'halt_safety' | 'reschedule' | 'language_punjabi'} SandboxIntent */

// Latin terms use \b; Devanagari/Gurmukhi terms cannot (JS \b is ASCII-only), so they match as substrings.
const HALT_RE =
  /\b(pain|dizzy|stop|chest|ruk|ruko|rukna|ruk jao|rukjao|dard|ghabrahat|chakkar|saans phool)\b|चक्कर|दर्द|घबराहट|रुक|सीने में|सांस फूल|साँस फूल|ਰੁਕ|ਦਰਦ|ਚੱਕਰ|ਘਬਰਾਹਟ|ਛਾਤੀ/i;

const RESCHEDULE_RE =
  /\b(kal karenge|kal kar|mann nahi|man nahi|aaj nahi)\b|मन नहीं|कल करेंगे|आज नहीं|ਕਲ ਕਰਾਂਗੇ|ਕੱਲ੍ਹ ਕਰਾਂਗੇ|ਅੱਜ ਨਹੀਂ/i;

const PUNJABI_SWITCH_RE = /\b(punjabi mein bolo|punjabi me)\b|ਪੰਜਾਬੀ ਵਿੱਚ|पंजाबी में/i;

/**
 * @param {string} text
 * @returns {{ intent: SandboxIntent, matched: string | null }}
 */
export function classifyUtterance(text) {
  const t = text.trim();
  if (!t) return { intent: "none", matched: null };
  // Safety first: pain/dizziness wins over reschedule or language requests in the same phrase.
  if (HALT_RE.test(t)) return { intent: "halt_safety", matched: "safety_halt" };
  if (PUNJABI_SWITCH_RE.test(t)) return { intent: "language_punjabi", matched: "punjabi_switch" };
  if (RESCHEDULE_RE.test(t)) return { intent: "reschedule", matched: "reschedule" };
  return { intent: "none", matched: null };
}

export const FALLBACK_REPLIES = {
  halt_safety: {
    en: "Stop. Sit down slowly. I am not a doctor — Rohit and Dr. Neha Mehta are getting a calm check alert.",
    hi: "रुकिए, धीरे बैठ जाइए। मैं डॉक्टर नहीं हूँ — रोहित और डॉ. नेहा मेहता को शांत चेक अलर्ट जा रहा है।",
    pa: "ਰੁਕੋ, ਹੌਲੀ ਬੈਠ ਜਾਓ। ਮੈਂ ਡਾਕਟਰ ਨਹੀਂ — ਰੋਹਿਤ ਅਤੇ ਡਾ. ਨੇਹਾ ਮਹਿਤਾ ਨੂੰ ਅਲਰਟ ਜਾ ਰਿਹਾ ਹੈ।",
  },
  reschedule: {
    en: "No problem, Papa ji. We will try again tomorrow morning — rest today.",
    hi: "कोई बात नहीं, पापा जी। कल सुबह फिर कोशिश करेंगे — आज आराम कीजिए।",
    pa: "ਕੋਈ ਗੱਲ ਨਹੀਂ, ਪਾਪਾ ਜੀ। ਕਲ ਸਵੇਰੇ ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰਾਂਗੇ — ਅੱਜ ਆਰਾਮ ਕਰੋ।",
  },
  language_punjabi: {
    en: "Theek hai — main Punjabi mein bolungi.",
    hi: "ठीक है — अब पंजाबी में बोलूँगी।",
    pa: "ਠੀਕ ਹੈ — ਹੁਣ ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲ ਕਰਾਂਗੀ।",
  },
  exercising: {
    en: "Gently lift both arms — I am counting with you. Say stop anytime.",
    hi: "धीरे दोनों हाथ उठाइए — मैं आपके साथ गिनती कर रही हूँ। कभी भी रुक कह सकते हैं।",
    pa: "ਹੌਲੀ ਦੋਵੇਂ ਭੁਜਾਵਾਂ ਚੁੱਕੋ — ਮੈਂ ਤੁਹਾਡੇ ਨਾਲ ਗਿਣਤੀ ਕਰ ਰਹੀ ਹਾਂ।",
  },
  calm_check: {
    en: "Thirty seconds calm check. Breathe slowly — no new moves until the timer ends.",
    hi: "तीस सेकंड शांत चेक। धीरे साँस लें — टाइमर खत्म तक नई कसरत नहीं।",
    pa: "ਤੀਂਹ ਸেকੰਡ ਸ਼ਾਂਤ ਚੈਕ। ਹੌਲੀ ਸਾਹ ਲਓ — ਟਾਈਮਰ ਤੱਕ ਨਵੀਂ ਕਸਰਤ ਨਹੀਂ।",
  },
};

/**
 * @param {SandboxStateId} state
 * @param {{ intent: SandboxIntent; utterance?: string; now?: number }} event
 * @returns {{
 *   state: SandboxStateId;
 *   intent: SandboxIntent;
 *   calmSecondsLeft: number | null;
 *   alertPhysio: boolean;
 *   alertWhatsapp: boolean;
 *   replyKey: keyof typeof FALLBACK_REPLIES;
 * }}
 */
export function reduceSandboxState(state, event) {
  const intent = event.intent ?? "none";
  let next = state;
  let calmSecondsLeft = state === "paused_calm_check" ? CALM_CHECK_SECONDS : null;
  let alertPhysio = false;
  let alertWhatsapp = false;
  let replyKey = "exercising";

  if (intent === "halt_safety") {
    next = "paused_calm_check";
    calmSecondsLeft = CALM_CHECK_SECONDS;
    alertPhysio = true;
    alertWhatsapp = true;
    replyKey = "halt_safety";
  } else if (intent === "reschedule") {
    next = "rescheduled";
    replyKey = "reschedule";
  } else if (intent === "language_punjabi") {
    next = "language_switch";
    replyKey = "language_punjabi";
  } else if (state === "idle" && event.utterance === "__start_exercise__") {
    next = "exercising";
    replyKey = "exercising";
  } else if (state === "paused_calm_check" && intent === "none") {
    next = "paused_calm_check";
    replyKey = "calm_check";
  }

  return {
    state: next,
    intent,
    calmSecondsLeft,
    alertPhysio,
    alertWhatsapp,
    replyKey,
  };
}

/** @returns {SandboxStateId} */
export function initialSandboxState() {
  return "idle";
}

/**
 * @param {keyof typeof FALLBACK_REPLIES} key
 * @param {'en' | 'hi' | 'pa'} lang
 */
export function pickFallbackReply(key, lang) {
  const block = FALLBACK_REPLIES[key] ?? FALLBACK_REPLIES.exercising;
  return block[lang] ?? block.en;
}