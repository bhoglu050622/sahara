import type { UiLang, WaKind } from "@/v3/contracts";

/** Wording mirrored from `public/calls/calls.js` `WA` object (en + hi). */
export const WA_COPY: Record<
  | "answered"
  | "stop"
  | "calmOk"
  | "calmNo"
  | "rf"
  | "rest"
  | "partial"
  | "missed1"
  | "missed2"
  | "physio"
  | "physio5"
  | "physioReport"
  | "done",
  { en: string; hi: string }
> = {
  answered: {
    en: "Papa ji picked up at 7:30 AM. Today\u2019s session is starting.",
    hi: "पापा जी ने सुबह 7:30 पर कॉल उठाया। आज का अभ्यास शुरू।",
  },
  stop: {
    en: "Papa ji pressed 9. The session stopped instantly. We\u2019ll check on him in 30 seconds.",
    hi: "पापा जी ने 9 दबाया। अभ्यास तुरंत रुका। 30 सेकंड में हाल पूछेंगे।",
  },
  calmOk: {
    en: "Calm check: Papa ji pressed 1. He\u2019s fine and resting.",
    hi: "हाल-चाल: पापा जी ने 1 दबाया। वे ठीक हैं, आराम कर रहे हैं।",
  },
  calmNo: {
    en: "Papa ji pressed 2: he is not okay. Please call him now.",
    hi: "पापा जी ने 2 दबाया: वे ठीक नहीं हैं। कृपया अभी कॉल करें।",
  },
  rf: {
    en: "Red flag, 7:41 AM: Papa ji said \u201cchest pain\u201d. Session stopped. Call him now. If it\u2019s severe, call 108.",
    hi: "रेड फ़्लैग, 7:41: पापा जी ने \u201cसीने में दर्द\u201d कहा। अभ्यास रोका गया। अभी कॉल करें। गंभीर हो तो 108 पर।",
  },
  rest: {
    en: "Rest day: Papa ji felt tired and pressed 2. No exercise today. Next call tomorrow at 7:30 AM.",
    hi: "आराम का दिन: पापा जी थके थे, 2 दबाया। आज अभ्यास नहीं। अगली कॉल कल सुबह 7:30।",
  },
  partial: {
    en: "Partial session: 2 of 3 moves. He skipped shoulder rolls by pressing 2. No pain reported.",
    hi: "आधा अभ्यास: 3 में से 2। कंधे घुमाना 2 दबाकर छोड़ा। कोई दर्द नहीं बताया।",
  },
  missed1: {
    en: "The 7:30 AM call wasn\u2019t answered. Trying again at 7:45.",
    hi: "7:30 की कॉल नहीं उठी। 7:45 पर फिर कोशिश करेंगे।",
  },
  missed2: {
    en: "Papa ji didn\u2019t pick up at 7:30 or 7:45. Maybe give him a quick call?",
    hi: "पापा जी ने 7:30 और 7:45 की कॉल नहीं उठाई। एक बार कॉल कर लें?",
  },
  physio: {
    en: "Physio session, knee plan week 3: pain 4 of 5, so Sahara slowed the pace and skipped step-ups. 2 of 3 exercises done.",
    hi: "फ़िज़ियो सत्र, घुटना प्लान हफ़्ता 3: दर्द 5 में से 4, इसलिए सहारा ने रफ़्तार धीमी की और सीढ़ी छोड़ी। 3 में से 2 अभ्यास पूरे।",
  },
  physio5: {
    en: "Papa ji rated knee pain 5 of 5. No exercise today. His physio has been told. You may want to call him.",
    hi: "पापा जी ने घुटने का दर्द 5 में से 5 बताया। आज अभ्यास नहीं। फ़िज़ियो को बता दिया। एक बार कॉल कर लें।",
  },
  physioReport: {
    en: "Report sent to Dr Mehta (physio): pain trend, reps, holds and the skipped exercise.",
    hi: "डॉ. मेहता (फ़िज़ियो) को रिपोर्ट भेजी: दर्द का रुझान, गिनती, होल्ड और छोड़ा गया अभ्यास।",
  },
  done: {
    en: "Day 1 done! 7 minutes, 3 of 3 moves, no pain. His 14-day streak has begun.",
    hi: "पहला दिन पूरा! 7 मिनट, 3 में से 3 अभ्यास, कोई दर्द नहीं। 14 दिन का सिलसिला शुरू।",
  },
};

const KIND_TO_WA: Partial<Record<WaKind, keyof typeof WA_COPY>> = {
  answered: "answered",
  stop: "stop",
  calm_ok: "calmOk",
  calm_not_ok: "calmNo",
  red_flag: "rf",
  rest: "rest",
  partial: "partial",
  missed: "missed1",
  missed_final: "missed2",
  pain_slow: "physio",
  pain_cancel: "physio5",
  physio_report: "physioReport",
  summary: "done",
};

const EXTRA_COPY: Record<"medicine_missed" | "early_warning" | "weekly_summary" | "disconnected", { en: string; hi: string }> = {
  disconnected: {
    en: "{name}'s call disconnected early after ~{secs}s (before finishing today's session). Reply 'call again' to ring {name} now, 'reschedule 6pm' to move it, or ask what happened — you can also send a voice note.",
    hi: "{name} की कॉल ~{secs} सेकंड बाद बीच में कट गई (आज का अभ्यास पूरा नहीं हुआ)। अभी दोबारा कॉल के लिए 'call again' लिखें, समय बदलने के लिए 'reschedule 6pm', या पूछें क्या हुआ — वॉइस नोट भी भेज सकते हैं।",
  },
  medicine_missed: {
    en: "Medicine check: Papa ji said he has not taken his BP tablet yet today. A gentle reminder may help.",
    hi: "दवा चेक: पापा जी ने बताया आज BP की गोली अभी नहीं ली। एक हल्का याद दिलाना अच्छा रहेगा।",
  },
  early_warning: {
    en: "Early warning for Dr Neha Mehta (physio): knee pain scores have been high for 3 days. Sahara has not changed the clinician plan.",
    hi: "डॉ. नेहा मेहता (फ़िज़ियो) के लिए शुरुआती चेतावनी: घुटने का दर्द 3 दिन से ज़्यादा रहा। सहारा ने क्लिनिशियन प्लान नहीं बदला।",
  },
  weekly_summary: {
    en: "Weekly summary for Papa ji is ready on the family dashboard (exercise coach, not a doctor).",
    hi: "पापा जी का साप्ताहिक सारांश परिवार डैशबोर्ड पर तैयार है (व्यायाम कोच, डॉक्टर नहीं)।",
  },
};

export type WaFill = {
  at?: string;
  callTime?: string;
  quote?: string;
  retryTime?: string;
  week?: number;
  done?: number;
  total?: number;
  minutes?: number;
  seconds?: number;
  name?: string;
};

export function formatIstClock(iso: string): string {
  const d = new Date(iso);
  const ist = new Date(d.getTime() + (d.getTimezoneOffset() + 330) * 60_000);
  let h = ist.getHours();
  const m = ist.getMinutes();
  const am = h < 12;
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${am ? "AM" : "PM"}`;
}

function applyFill(text: string, fill: WaFill, lang: UiLang): string {
  let out = text;
  if (fill.at) {
    const clock = formatIstClock(fill.at);
    out = out.replace(/7:30 AM/g, clock).replace(/7:41 AM/g, clock).replace(/7:41/g, clock.split(" ")[0] ?? clock);
    if (lang === "hi") {
      out = out.replace(/7:30/g, clock.split(" ")[0] ?? clock);
    }
  }
  if (fill.callTime) {
    out = out.replace(/7:30 AM/g, fill.callTime).replace(/7:30/g, fill.callTime.replace(/\s*AM|\s*PM/i, "").trim());
  }
  if (fill.retryTime) {
    out = out.replace(/7:45/g, fill.retryTime);
  }
  if (fill.quote) {
    const q = fill.quote;
    out = out.replace(/\u201cchest pain\u201d/g, `\u201c${q}\u201d`).replace(/"chest pain"/g, `"${q}"`);
    out = out.replace(/\u201cसीने में दर्द\u201d/g, `\u201c${q}\u201d`);
  }
  if (fill.week != null) {
    out = out.replace(/week 3/gi, `week ${fill.week}`);
    out = out.replace(/हफ़्ता 3/g, `हफ़्ता ${fill.week}`).replace(/हफ्ता 3/g, `हफ्ता ${fill.week}`);
  }
  if (fill.done != null && fill.total != null) {
    out = out
      .replace(/2 of 3/g, `${fill.done} of ${fill.total}`)
      .replace(/3 में से 2/g, `${fill.total} में से ${fill.done}`);
  }
  out = out.replace(/\{secs\}/g, String(fill.seconds ?? 0)).replace(/\{name\}/g, fill.name ?? "Papa ji");
  if (fill.minutes != null) {
    out = out.replace(/7 minutes/g, `${fill.minutes} minutes`).replace(/7 मिनट/g, `${fill.minutes} मिनट`);
  }
  return out;
}

export function renderWaBody(kind: WaKind, lang: UiLang, fill: WaFill = {}): string {
  const key = KIND_TO_WA[kind];
  if (key) {
    const base = WA_COPY[key][lang];
    return applyFill(base, fill, lang);
  }
  const extra = EXTRA_COPY[kind as keyof typeof EXTRA_COPY];
  if (extra) return applyFill(extra[lang], fill, lang);
  return lang === "hi" ? "सहारा अपडेट।" : "Sahara update.";
}

export function allWaKindsForSnapshot(): WaKind[] {
  return [
    "answered",
    "stop",
    "calm_ok",
    "calm_not_ok",
    "red_flag",
    "rest",
    "partial",
    "missed",
    "missed_final",
    "pain_slow",
    "pain_cancel",
    "medicine_missed",
    "weekly_summary",
    "physio_report",
    "early_warning",
    "summary",
  ];
}