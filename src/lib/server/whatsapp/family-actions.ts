import type { Elder } from "@/lib/types";
import { readStore, updateStore } from "@/lib/server/store";
import { placeCall } from "@/lib/server/providers";
import { toE164 } from "@/lib/phone";
import { DEMO_ELDER_PHONE, LEGACY_DEMO_ELDER_PHONE } from "@/lib/auth/constants";

export type FamilyIntent =
  | { kind: "recall" }
  | { kind: "reschedule"; time: string | null }
  | { kind: "why" }
  | { kind: "yes" }
  | { kind: "no" }
  | { kind: "none" };

const RECALL = /(call\s*(him|her|papa|again|now|back)|re-?call|ring\s*(him|her|papa)?\s*(now|again)?|dobara|phir\s*se\s*call|fir\s*se\s*call|call\s*karo|call\s*kar\s*do|abhi\s*call|फिर से कॉल|दोबारा|कॉल करो|ਦੁਬਾਰਾ)/i;
const RESCHED = /(reschedul|re-?schedule|move\s*(it|the\s*call)|call\s*(at|kal|tomorrow)|change\s*(the\s*)?time|baje|बजे|ਵਜੇ|kal\s*subah|tomorrow)/i;
const WHY = /(what\s*(was\s*)?(the\s*)?(problem|issue|happened)|why\s*(did|was)?.*(disconnect|cut|drop|end)|kya\s*hua|kyu(n)?\s*kat|kyon\s*kat|kya\s*problem|क्या हुआ|क्यों कट|ਕੀ ਹੋਇਆ)/i;
const YES = /^(yes|yeah|yep|ok|okay|haan|ha|han|haanji|haan ji|ji|sure|please|हाँ|हां|ਹਾਂ)[.! ]*$/i;
const NO = /^(no|nahi|nahin|na|later|नहीं|ਨਹੀਂ)[.! ]*$/i;

/** "6pm", "7:30 pm", "18:00", "kal subah 8 baje" → "HH:MM" (24h). */
export function parseTime(text: string): string | null {
  const t = text.toLowerCase();
  const m = t.match(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  const ap = m[3]?.replace(/\./g, "");
  if (h > 23 || min > 59) return null;
  if (ap === "pm" && h < 12) h += 12;
  else if (ap === "am" && h === 12) h = 0;
  else if (!ap) {
    if (/(shaam|sham|evening|raat|night|dopahar|afternoon|शाम|रात)/.test(t) && h < 12) h += 12;
    else if (!/(subah|morning|सुबह)/.test(t) && h >= 1 && h <= 6) h += 12;
  }
  return String(h).padStart(2, "0") + ":" + String(min).padStart(2, "0");
}

export function parseFamilyIntent(text: string): FamilyIntent {
  const t = text.trim();
  if (!t) return { kind: "none" };
  if (YES.test(t)) return { kind: "yes" };
  if (NO.test(t)) return { kind: "no" };
  if (WHY.test(t)) return { kind: "why" };
  if (RESCHED.test(t) && parseTime(t)) return { kind: "reschedule", time: parseTime(t) };
  if (RECALL.test(t)) return { kind: "recall" };
  if (RESCHED.test(t)) return { kind: "reschedule", time: null };
  return { kind: "none" };
}

function isHinglish(text: string): boolean {
  return /[\u0900-\u097F]/.test(text) || /\b(kya|hua|karo|kyu|kyon|dobara|baje|kal|haan|nahi)\b/i.test(text);
}

function fmt12(hm: string): string {
  const [h, m] = hm.split(":").map(Number);
  return ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + " " + (h < 12 ? "AM" : "PM");
}

function setPending(elderId: string, on: boolean): void {
  updateStore((data) => {
    if (!data.familyPending) data.familyPending = {};
    if (on) data.familyPending[elderId] = { offer: "recall", at: new Date().toISOString() };
    else delete data.familyPending[elderId];
  });
}

function resolveDialTarget(elder: Elder): Elder {
  const pilot = process.env.SAHARA_PILOT_PHONE?.trim();
  const e164 = toE164(elder.phone);
  const canonical = e164 === LEGACY_DEMO_ELDER_PHONE ? DEMO_ELDER_PHONE : e164;
  const resolved = pilot && canonical === DEMO_ELDER_PHONE ? toE164(pilot) : canonical;
  return resolved !== elder.phone ? { ...elder, phone: resolved } : elder;
}

export type FamilyActionDeps = {
  placeCall?: (elder: Elder) => Promise<{ placed?: boolean; detail?: string }>;
};

/** Execute a family member's WhatsApp reply (text or transcribed voice note). Returns the reply to send back. */
export async function handleFamilyReply(elder: Elder, text: string, deps: FamilyActionDeps = {}): Promise<{ intent: FamilyIntent["kind"]; reply: string | null }> {
  const intent = parseFamilyIntent(text);
  const hi = isHinglish(text);
  const name = elder.salutation || elder.name || "Papa ji";
  const pending = readStore().familyPending?.[elder.id];
  const pendingFresh = pending && Date.now() - Date.parse(pending.at) < 6 * 60 * 60 * 1000;

  if (intent.kind === "recall" || (intent.kind === "yes" && pendingFresh)) {
    setPending(elder.id, false);
    const dial = deps.placeCall ?? ((e: Elder) => placeCall(e) as Promise<{ placed?: boolean; detail?: string }>);
    try {
      const res = await dial(resolveDialTarget(elder));
      if (res?.placed === false) {
        return { intent: "recall", reply: hi ? `${name} ko call nahi lag paayi (${res.detail ?? "carrier error"}). Thodi der mein phir try karein?` : `Couldn't place the call to ${name} (${res.detail ?? "carrier error"}). Want me to try again in a few minutes?` };
      }
    } catch (err) {
      return { intent: "recall", reply: hi ? `${name} ko call nahi lag paayi. Thodi der mein phir try karein?` : `Couldn't place the call to ${name} right now. Want me to try again in a few minutes?` };
    }
    return { intent: "recall", reply: hi ? `${name} ko abhi call kar rahe hain...` : `Calling ${name} right now...` };
  }

  if (intent.kind === "reschedule") {
    if (!intent.time) {
      return { intent: "reschedule", reply: hi ? "Kis samay call karein? Jaise 'reschedule 6pm' likhein." : "What time should I call? Reply e.g. 'reschedule 6pm'." };
    }
    const time = intent.time;
    updateStore((data) => {
      const e = data.elders.find((x) => x.id === elder.id);
      if (e) e.callTime = time;
      if (data.familyPending) delete data.familyPending[elder.id];
    });
    return { intent: "reschedule", reply: hi ? `Ho gaya — ${name} ki call ab ${fmt12(time)} par hogi.` : `Done — ${name}'s call is now set for ${fmt12(time)}.` };
  }

  if (intent.kind === "why") {
    const calls = (readStore().calls ?? []).filter((c) => c.elderId === elder.id);
    const last = calls.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))[0];
    setPending(elder.id, true);
    if (!last) {
      return { intent: "why", reply: hi ? `Aaj ${name} ki koi call record nahi hui. Kya main abhi ${name} ko call karun, ya baad ka time rakhun?` : `I don't see a call for ${name} yet. Would you like me to call ${name} again right now, or reschedule for later?` };
    }
    const secs = last.durationSec ?? (last.endedAt ? Math.round((Date.parse(last.endedAt) - Date.parse(last.startedAt)) / 1000) : null);
    const status = last.endStatus ?? (last.stopReason === "hangup" ? "disconnected_early" : last.phase === "ended" ? "completed" : "stopped");
    const reason = last.disconnectReason ?? (last.stopReason === "hangup" ? "the phone line hung up before the session finished" : String(last.stopReason ?? last.phase));
    const dur = secs != null ? (hi ? `~${secs} second` : `~${secs}s`) : hi ? "kuch der" : "a short while";
    const what = status === "completed"
      ? (hi ? `Pichli call poori hui (${dur}).` : `The last call completed normally (${dur}).`)
      : (hi ? `Pichli call ${dur} baad kat gayi — ${reason}. Aaj ka abhyas poora nahi hua.` : `The last call ended after ${dur} — ${reason}. Today's session wasn't finished.`);
    const snippet = last.transcriptSnippet ? (hi ? ` Aakhri baat: "${last.transcriptSnippet.slice(0, 120)}"` : ` Last thing heard: "${last.transcriptSnippet.slice(0, 120)}"`) : "";
    const ask = hi ? ` Kya main ${name} ko abhi dobara call karun, ya baad ke liye reschedule karun?` : ` Would you like me to call ${name} again right now, or reschedule for later?`;
    return { intent: "why", reply: what + snippet + ask };
  }

  if (intent.kind === "no" && pendingFresh) {
    setPending(elder.id, false);
    return { intent: "no", reply: hi ? "Theek hai. Time badalna ho to 'reschedule 6pm' likhein." : "Okay. Reply 'reschedule 6pm' anytime to move the call." };
  }
  return { intent: intent.kind, reply: null };
}
