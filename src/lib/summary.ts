import type { Elder, PainLevel, RedFlag, RedFlagCategory, SessionRecord } from "@/lib/types";
import { formatClock } from "@/lib/conversation/language";
import { formatPhone } from "@/lib/validation";

export const PAIN_LABEL: Record<PainLevel, { roman: string; hi: string; en: string; score: number }> = {
  low: { roman: "kam", hi: "कम", en: "Low", score: 1 },
  medium: { roman: "thoda", hi: "थोड़ा", en: "Some", score: 2 },
  high: { roman: "bahut", hi: "बहुत", en: "High", score: 3 },
};

export const RED_FLAG_LABEL: Record<RedFlagCategory, string> = {
  chest: "seene mein dard (chest pain)",
  breath: "saans ki takleef (breathlessness)",
  dizzy: "chakkar (dizziness)",
  fall: "girne ki baat (possible fall)",
  sharp_pain: "tez dard / tees (sharp pain)",
  bleeding: "khoon (bleeding)",
  keypad_pain: "keypad par dard bataya (pain reported on keypad)",
};

function painPhrase(s: SessionRecord): string | null {
  if (s.painBefore && s.painAfter) {
    return `Dard pehle '${PAIN_LABEL[s.painBefore].roman}', baad mein '${PAIN_LABEL[s.painAfter].roman}'.`;
  }
  if (s.painBefore) return `Shuru mein dard '${PAIN_LABEL[s.painBefore].roman}' bataya.`;
  return null;
}

export function redFlagReason(flag: RedFlag): string {
  return RED_FLAG_LABEL[flag.category];
}

/** The daily family update, written the way a caring neighbour would text it. */
export function buildSummaryMessage(elder: Elder, s: SessionRecord): string {
  const who = elder.salutation;
  const lines: string[] = [];
  const count = `${s.exercisesTotal} mein se ${s.exercisesDone} exercise`;
  const pain = painPhrase(s);

  switch (s.status) {
    case "completed":
      lines.push(`${who} ne aaj ka session kiya. ${count}.`);
      if (pain) lines.push(pain);
      if (s.routine === "gentle") lines.push("Dard zyada tha, isliye aaj halki saans aur stretching karayi.");
      if (s.tomorrowConfirmed === true) lines.push(`Kal ${formatClock(elder.callTime)} ke liye haan bola.`);
      if (s.tomorrowConfirmed === false) lines.push("Kal ka samay badalna chahte hain, ek baar baat kar lijiye.");
      break;
    case "stopped":
      if (s.redFlag) {
        lines.push(`${who} ka session beech mein roka gaya: ${redFlagReason(s.redFlag)}. ${count} ho payi thi.`);
      } else {
        lines.push(`${who} ne ${count} ki, phir session roka gaya. Aaj unse ek baar baat kar lijiye.`);
      }
      if (pain) lines.push(pain);
      break;
    case "skipped":
      lines.push(`${who} ne aaj session nahi kiya ('abhi nahi' bola). Kal ${formatClock(elder.callTime)} phir call hogi.`);
      break;
    case "rescheduled":
      lines.push(`${who} ne kaha 'baad mein'. Sahara aadhe ghante baad phir call karegi.`);
      break;
    case "no_response":
      if (s.exercisesDone > 0) lines.push(`${who} ne ${count} ki, phir call par jawab aana band ho gaya.`);
      else lines.push(`${who} ne aaj call par jawab nahi diya.`);
      lines.push("Ek baar unka haal-chaal le lijiye.");
      break;
  }

  const extraConcerns = s.concerns.filter((c) => !c.startsWith("Shuru mein dard"));
  if (extraConcerns.length && s.status !== "no_response") lines.push(`Dhyan dein: ${extraConcerns.join(" ")}`);
  if (s.redFlag && s.status === "completed") lines.push(`Dhyan dein: session ke baad ${redFlagReason(s.redFlag)} bataya.`);
  lines.push("— Sahara (exercise coach, doctor nahi)");
  return lines.join("\n");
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
