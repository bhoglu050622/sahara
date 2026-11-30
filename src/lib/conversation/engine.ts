import type { Condition, Language, PainLevel, RedFlag, Routine, SessionStatus } from "@/lib/types";
import { CONDITION_LABELS, COUNT_WORDS, ORDINALS, routineFor, type Bilingual, type Exercise } from "./exercises";
import {
  detectRedFlag,
  matchFeedback,
  matchPain,
  matchPainSeverity,
  matchYesNo,
  type Feedback,
  type YesNo,
} from "./intents";
import { greetingFor, praiseFor, salutationDeva, speakText, spokenTime } from "./language";

export type Expect =
  | "consent"
  | "reschedule"
  | "pain_before"
  | "feedback"
  | "pain_probe"
  | "pain_after"
  | "confirm_tomorrow";

export interface EngineConfig {
  salutation: string;
  condition: Condition;
  language: Language;
  callTime: string;
  /** Fewer repetitions per exercise, for demos. */
  quick?: boolean;
}

export interface SpokenLine {
  /** Roman (Hinglish) text shown in the transcript. */
  text: string;
  /** Devanagari text, shown as a subtitle. */
  alt: string;
  /** What the speech synthesiser should read. */
  speak: string;
  kind: "speech" | "count" | "alert";
  pauseAfterMs: number;
  count?: { value: number; total: number; unit: Exercise["unit"] };
  exercise?: { index: number; total: number; name: string; english: string };
}

export interface EngineState {
  config: EngineConfig;
  started: boolean;
  awaiting: Expect | null;
  ended: boolean;
  status: SessionStatus | null;
  routine: Routine;
  exercises: Exercise[];
  exerciseIndex: number;
  exercisesDone: number;
  completedIds: string[];
  painBefore: PainLevel | null;
  painAfter: PainLevel | null;
  misheard: number;
  silences: number;
  keypadMode: boolean;
  keypadUsed: boolean;
  redFlag: RedFlag | null;
  concerns: string[];
  tomorrowConfirmed: boolean | null;
}

export type EngineEvent =
  | { type: "start" }
  | { type: "utterance"; text: string; alternatives?: string[]; confidence?: number }
  | { type: "keypad"; key: string }
  | { type: "silence" }
  /** `midExercise`: the line was cut while Sahara was still counting, so that exercise is not done. */
  | { type: "hangup"; midExercise?: boolean };

export interface StepResult {
  state: EngineState;
  lines: SpokenLine[];
}

export const LOW_CONFIDENCE = 0.4;
export const SILENCE_TIMEOUT_MS = 8000;

const YES_NO_EXPECTS: Expect[] = ["consent", "reschedule", "confirm_tomorrow"];
const PAIN_EXPECTS: Expect[] = ["pain_before", "pain_after"];

export function expectKind(expect: Expect): "yesno" | "pain" | "feedback" | "probe" {
  if (YES_NO_EXPECTS.includes(expect)) return "yesno";
  if (PAIN_EXPECTS.includes(expect)) return "pain";
  return expect === "feedback" ? "feedback" : "probe";
}

/** Keys the on-screen / phone keypad accepts for a question, with their meaning. */
export function keypadOptions(expect: Expect): { key: string; label: string; hi: string }[] {
  switch (expectKind(expect)) {
    case "yesno":
      return [
        { key: "1", label: "Haan", hi: "हाँ" },
        { key: "2", label: "Na", hi: "ना" },
      ];
    case "pain":
      return [
        { key: "1", label: "Kam", hi: "कम" },
        { key: "2", label: "Thoda", hi: "थोड़ा" },
        { key: "3", label: "Bahut", hi: "बहुत" },
      ];
    case "feedback":
      return [
        { key: "1", label: "Theek", hi: "ठीक" },
        { key: "2", label: "Dard", hi: "दर्द" },
      ];
    case "probe":
      return [
        { key: "1", label: "Thoda", hi: "थोड़ा" },
        { key: "2", label: "Bahut", hi: "बहुत" },
      ];
  }
}

export function createEngine(config: EngineConfig): EngineState {
  return {
    config,
    started: false,
    awaiting: null,
    ended: false,
    status: null,
    routine: "standard",
    exercises: routineFor(config.condition, "standard"),
    exerciseIndex: 0,
    exercisesDone: 0,
    completedIds: [],
    painBefore: null,
    painAfter: null,
    misheard: 0,
    silences: 0,
    keypadMode: false,
    keypadUsed: false,
    redFlag: null,
    concerns: [],
    tomorrowConfirmed: null,
  };
}

/** Builds a bilingual line; `sal` placeholders are filled with the elder's salutation. */
class Speaker {
  readonly lines: SpokenLine[] = [];
  constructor(private readonly s: EngineState) {}

  get sal(): Bilingual {
    return { roman: this.s.config.salutation, deva: salutationDeva(this.s.config.salutation) };
  }

  say(line: Bilingual, opts: Partial<Omit<SpokenLine, "text" | "alt" | "speak">> = {}) {
    this.lines.push({
      text: line.roman,
      alt: line.deva,
      speak: speakText(line, this.s.config.language),
      kind: opts.kind ?? "speech",
      pauseAfterMs: opts.pauseAfterMs ?? 350,
      count: opts.count,
      exercise: opts.exercise,
    });
  }
}

const L = (roman: string, deva: string): Bilingual => ({ roman, deva });

function bodyPart(s: EngineState): Bilingual {
  return CONDITION_LABELS[s.config.condition].bodyPart;
}

function tomorrowTime(s: EngineState): Bilingual {
  const t = spokenTime(s.config.callTime);
  const hour = parseInt(s.config.callTime.split(":")[0] ?? "7", 10);
  return hour < 12 ? L(`kal subah ${t.roman}`, `कल सुबह ${t.deva}`) : L(`kal ${t.roman}`, `कल ${t.deva}`);
}

function question(s: EngineState, expect: Expect, short = false): Bilingual {
  const part = bodyPart(s);
  switch (expect) {
    case "consent":
      return short
        ? L("Aaj ki kasrat karein? Haan ya na?", "आज की कसरत करें? हाँ या ना?")
        : L("Aaj ke 10 minute ki kasrat karein?", "आज के 10 मिनट की कसरत करें?");
    case "reschedule":
      return L("Aadhe ghante baad call karoon?", "आधे घंटे बाद कॉल करूँ?");
    case "pain_before":
      return L(
        `Aaj ${part.roman} dard kitna hai? Kam, thoda, ya bahut?`,
        `आज ${part.deva} दर्द कितना है? कम, थोड़ा, या बहुत?`,
      );
    case "feedback":
      return L("Theek laga? Koi dard?", "ठीक लगा? कोई दर्द?");
    case "pain_probe":
      return L("Dard thoda hai ya bahut?", "दर्द थोड़ा है या बहुत?");
    case "pain_after":
      return L(
        `Ab ${part.roman} dard kaisa hai? Kam, thoda, ya bahut?`,
        `अब ${part.deva} दर्द कैसा है? कम, थोड़ा, या बहुत?`,
      );
    case "confirm_tomorrow": {
      const t = tomorrowTime(s);
      return L(`${capitalize(t.roman)} phir call karoon?`, `${t.deva} फिर कॉल करूँ?`);
    }
  }
}

function simpleRetry(expect: Expect): Bilingual {
  switch (expectKind(expect)) {
    case "yesno":
      return L("Maaf kijiye, phir se boliye. Haan ya na?", "माफ़ कीजिए, फिर से बोलिए। हाँ या ना?");
    case "pain":
      return L("Maaf kijiye, phir se boliye. Kam, thoda, ya bahut?", "माफ़ कीजिए, फिर से बोलिए। कम, थोड़ा, या बहुत?");
    case "feedback":
      return L("Maaf kijiye, phir se boliye. Theek hai, ya dard hai?", "माफ़ कीजिए, फिर से बोलिए। ठीक है, या दर्द है?");
    case "probe":
      return L("Maaf kijiye, phir se boliye. Thoda ya bahut?", "माफ़ कीजिए, फिर से बोलिए। थोड़ा या बहुत?");
  }
}

function keypadHint(expect: Expect): Bilingual {
  switch (expectKind(expect)) {
    case "yesno":
      return L("Haan ke liye 1 dabaiye. Na ke liye 2 dabaiye.", "हाँ के लिए 1 दबाइए। ना के लिए 2 दबाइए।");
    case "pain":
      return L(
        "Kam ke liye 1, thoda ke liye 2, bahut ke liye 3 dabaiye.",
        "कम के लिए 1, थोड़ा के लिए 2, बहुत के लिए 3 दबाइए।",
      );
    case "feedback":
      return L("Theek hai to 1 dabaiye. Dard ho to 2 dabaiye.", "ठीक है तो 1 दबाइए। दर्द हो तो 2 दबाइए।");
    case "probe":
      return L("Thoda dard ho to 1, bahut ho to 2 dabaiye.", "थोड़ा दर्द हो तो 1, बहुत हो तो 2 दबाइए।");
  }
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function ask(s: EngineState, sp: Speaker, expect: Expect, short = false) {
  s.awaiting = expect;
  s.misheard = 0;
  sp.say(question(s, expect, short), { pauseAfterMs: 200 });
  if (s.keypadMode) sp.say(keypadHint(expect), { pauseAfterMs: 200 });
}

function end(s: EngineState, status: SessionStatus) {
  s.status = status;
  s.awaiting = null;
  s.ended = true;
}

function startExercise(s: EngineState, sp: Speaker) {
  const ex = s.exercises[s.exerciseIndex];
  const total = s.exercises.length;
  const ordinal = s.exerciseIndex === total - 1 ? ORDINALS[3] : ORDINALS[s.exerciseIndex] ?? ORDINALS[3];
  sp.say(L(`${ordinal.roman} kasrat: ${ex.name.roman}.`, `${ordinal.deva} कसरत: ${ex.name.deva}।`), {
    pauseAfterMs: 400,
    exercise: { index: s.exerciseIndex, total, name: ex.name.roman, english: ex.english },
  });
  sp.say(ex.instruction, { pauseAfterMs: 600 });
  const n = s.config.quick ? ex.quickCount : ex.count;
  sp.say(
    ex.unit === "seconds"
      ? L(`Main ${COUNT_WORDS[n - 1].roman.toLowerCase()} tak ginti karti hoon. Shuru kijiye.`, `मैं ${COUNT_WORDS[n - 1].deva} तक गिनती करती हूँ। शुरू कीजिए।`)
      : L("Main ginti karti hoon. Shuru kijiye.", "मैं गिनती करती हूँ। शुरू कीजिए।"),
    { pauseAfterMs: 700 },
  );
  const gap = s.config.quick ? 450 : ex.unit === "seconds" ? 650 : 1100;
  for (let k = 1; k <= n; k++) {
    const w = COUNT_WORDS[k - 1];
    sp.say(L(`${w.roman}...`, `${w.deva}...`), {
      kind: "count",
      pauseAfterMs: gap,
      count: { value: k, total: n, unit: ex.unit },
    });
  }
  sp.say(L("Shabash!", "शाबाश!"), { pauseAfterMs: 400 });
  s.exercisesDone += 1;
  s.completedIds.push(ex.id);
  ask(s, sp, "feedback");
}

function nextOrClose(s: EngineState, sp: Speaker) {
  if (s.exerciseIndex < s.exercises.length - 1) {
    s.exerciseIndex += 1;
    sp.say(L("Bahut accha. Ab agli kasrat.", "बहुत अच्छा। अब अगली कसरत।"), { pauseAfterMs: 500 });
    startExercise(s, sp);
    return;
  }
  const praise = praiseFor(s.config.language);
  sp.say(L(`${praise.roman} ${sp.sal.roman}, aaj ka kaam ho gaya!`, `${praise.deva} ${sp.sal.deva}, आज का काम हो गया!`), {
    pauseAfterMs: 500,
  });
  ask(s, sp, "pain_after");
}

function stopForRedFlag(s: EngineState, sp: Speaker, flag: RedFlag) {
  s.redFlag = flag;
  sp.say(L("Ruk jaiye, baith jaiye. Main ghar walon ko bata rahi hoon.", "रुक जाइए, बैठ जाइए। मैं घर वालों को बता रही हूँ।"), {
    kind: "alert",
    pauseAfterMs: 500,
  });
  sp.say(
    L(
      "Aaram se baithe rahiye. Aaj ki kasrat yahin band. Takleef badhe to turant 108 par call kijiye.",
      "आराम से बैठे रहिए। आज की कसरत यहीं बंद। तकलीफ़ बढ़े तो तुरंत 108 पर कॉल कीजिए।",
    ),
    { kind: "alert", pauseAfterMs: 300 },
  );
  const afterExercises = s.awaiting === "pain_after" || s.awaiting === "confirm_tomorrow";
  end(s, afterExercises ? "completed" : "stopped");
}

function gentleStop(s: EngineState, sp: Speaker, quote: string) {
  s.concerns.push(`Session beech mein roka: "${quote}"`);
  sp.say(
    L(
      `Koi baat nahi, ${sp.sal.roman}. Aaj yahin rok dete hain. Aaram kijiye aur paani pee lijiye. Main ghar walon ko bata dungi. Namaste.`,
      `कोई बात नहीं, ${sp.sal.deva}। आज यहीं रोक देते हैं। आराम कीजिए और पानी पी लीजिए। मैं घर वालों को बता दूँगी। नमस्ते।`,
    ),
  );
  end(s, "stopped");
}

function misheard(s: EngineState, sp: Speaker) {
  const expect = s.awaiting!;
  s.misheard += 1;
  if (s.misheard === 1 && !s.keypadMode) {
    sp.say(simpleRetry(expect), { pauseAfterMs: 200 });
    return;
  }
  s.keypadMode = true;
  sp.say(L("Koi baat nahi.", "कोई बात नहीं।"), { pauseAfterMs: 200 });
  sp.say(keypadHint(expect), { pauseAfterMs: 200 });
}

type Answer =
  | { kind: "yesno"; value: YesNo }
  | { kind: "pain"; value: PainLevel }
  | { kind: "feedback"; value: Feedback }
  | { kind: "probe"; value: "mild" | "severe" };

function interpret(expect: Expect, text: string): Answer | null {
  switch (expectKind(expect)) {
    case "yesno": {
      const v = matchYesNo(text);
      return v ? { kind: "yesno", value: v } : null;
    }
    case "pain": {
      const v = matchPain(text);
      return v ? { kind: "pain", value: v } : null;
    }
    case "feedback": {
      const v = matchFeedback(text);
      return v ? { kind: "feedback", value: v } : null;
    }
    case "probe": {
      const v = matchPainSeverity(text);
      return v ? { kind: "probe", value: v } : null;
    }
  }
}

function keypadAnswer(expect: Expect, key: string): Answer | "pain_alert" | null {
  switch (expectKind(expect)) {
    case "yesno":
      return key === "1" ? { kind: "yesno", value: "yes" } : key === "2" ? { kind: "yesno", value: "no" } : null;
    case "pain": {
      const map: Record<string, PainLevel> = { "1": "low", "2": "medium", "3": "high" };
      return map[key] ? { kind: "pain", value: map[key] } : null;
    }
    case "feedback":
      // On a keypad we cannot tell a twinge from sharp pain, so "2 = dard" is treated as a red flag.
      return key === "1" ? { kind: "feedback", value: "fine" } : key === "2" ? "pain_alert" : null;
    case "probe":
      return key === "1" ? { kind: "probe", value: "mild" } : key === "2" ? { kind: "probe", value: "severe" } : null;
  }
}

const PAIN_WORD: Record<PainLevel, string> = { low: "kam", medium: "thoda", high: "bahut" };

function apply(s: EngineState, sp: Speaker, answer: Answer, quote: string) {
  const expect = s.awaiting!;
  s.misheard = 0;
  switch (expect) {
    case "consent": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "yes") {
        sp.say(L("Bahut accha!", "बहुत अच्छा!"), { pauseAfterMs: 250 });
        ask(s, sp, "pain_before");
      } else {
        sp.say(L("Koi baat nahi.", "कोई बात नहीं।"), { pauseAfterMs: 250 });
        ask(s, sp, "reschedule");
      }
      return;
    }
    case "reschedule": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "no") {
        const t = tomorrowTime(s);
        sp.say(
          L(
            `Theek hai, main ${t.roman} phir call karungi. Apna dhyan rakhiye. Namaste.`,
            `ठीक है, मैं ${t.deva} फिर कॉल करूँगी। अपना ध्यान रखिए। नमस्ते।`,
          ),
        );
        end(s, "skipped");
      } else {
        sp.say(
          L(
            `Theek hai ${sp.sal.roman}, main aadhe ghante baad phir call karungi. Namaste.`,
            `ठीक है ${sp.sal.deva}, मैं आधे घंटे बाद फिर कॉल करूँगी। नमस्ते।`,
          ),
        );
        end(s, "rescheduled");
      }
      return;
    }
    case "pain_before": {
      if (answer.kind !== "pain") return;
      s.painBefore = answer.value;
      if (answer.value === "high") {
        s.routine = "gentle";
        s.exercises = routineFor(s.config.condition, "gentle");
        s.concerns.push("Shuru mein dard 'bahut' tha, isliye halki saans aur stretching karayi.");
        sp.say(
          L(
            "Koi baat nahi. Aaj hum sirf halki saans aur stretching karenge.",
            "कोई बात नहीं। आज हम सिर्फ़ हल्की साँस और स्ट्रेचिंग करेंगे।",
          ),
          { pauseAfterMs: 500 },
        );
      } else if (answer.value === "medium") {
        sp.say(L("Theek hai, aaj dheere-dheere karenge.", "ठीक है, आज धीरे-धीरे करेंगे।"), { pauseAfterMs: 500 });
      } else {
        sp.say(L("Yeh sunkar accha laga!", "यह सुनकर अच्छा लगा!"), { pauseAfterMs: 500 });
      }
      sp.say(L("Aaj chaar aasaan kasratein hain.", "आज चार आसान कसरतें हैं।"), { pauseAfterMs: 500 });
      s.exerciseIndex = 0;
      startExercise(s, sp);
      return;
    }
    case "feedback": {
      if (answer.kind !== "feedback") return;
      const ex = s.exercises[s.exerciseIndex];
      switch (answer.value) {
        case "fine":
          nextOrClose(s, sp);
          return;
        case "mild":
          s.concerns.push(`${ex.english}: thoda dard bataya.`);
          sp.say(L("Theek hai, agli kasrat aur dheere karenge.", "ठीक है, अगली कसरत और धीरे करेंगे।"), { pauseAfterMs: 400 });
          nextOrClose(s, sp);
          return;
        case "pain_unspecified":
          ask(s, sp, "pain_probe");
          return;
        case "discomfort":
        case "stop":
          gentleStop(s, sp, quote);
          return;
      }
      return;
    }
    case "pain_probe": {
      if (answer.kind !== "probe") return;
      const ex = s.exercises[s.exerciseIndex];
      if (answer.value === "severe") {
        stopForRedFlag(s, sp, { category: "sharp_pain", term: "bahut dard", quote });
        return;
      }
      s.concerns.push(`${ex.english}: thoda dard bataya.`);
      sp.say(L("Theek hai, agli kasrat aur dheere karenge.", "ठीक है, अगली कसरत और धीरे करेंगे।"), { pauseAfterMs: 400 });
      nextOrClose(s, sp);
      return;
    }
    case "pain_after": {
      if (answer.kind !== "pain") return;
      s.painAfter = answer.value;
      if (answer.value === "high") {
        s.concerns.push("Session ke baad dard 'bahut' bataya.");
        sp.say(L("Aaram kijiye. Main ghar walon ko bata dungi.", "आराम कीजिए। मैं घर वालों को बता दूँगी।"), { pauseAfterMs: 400 });
      } else if (answer.value === "medium") {
        sp.say(L("Theek hai. Thoda aaram kijiye.", "ठीक है। थोड़ा आराम कीजिए।"), { pauseAfterMs: 400 });
      } else {
        sp.say(L("Yeh sunkar bahut accha laga.", "यह सुनकर बहुत अच्छा लगा।"), { pauseAfterMs: 400 });
      }
      ask(s, sp, "confirm_tomorrow");
      return;
    }
    case "confirm_tomorrow": {
      if (answer.kind !== "yesno") return;
      const t = tomorrowTime(s);
      if (answer.value === "no") {
        s.tomorrowConfirmed = false;
        sp.say(
          L(
            "Koi baat nahi. Main ghar walon ko samay badalne ke liye bata dungi. Apna dhyan rakhiye. Namaste!",
            "कोई बात नहीं। मैं घर वालों को समय बदलने के लिए बता दूँगी। अपना ध्यान रखिए। नमस्ते!",
          ),
        );
      } else {
        s.tomorrowConfirmed = true;
        sp.say(
          L(
            `Bahut accha. ${capitalize(t.roman)} baat karte hain. Apna dhyan rakhiye. Namaste!`,
            `बहुत अच्छा। ${t.deva} बात करते हैं। अपना ध्यान रखिए। नमस्ते!`,
          ),
        );
      }
      end(s, "completed");
      return;
    }
  }
}

function cloneState(state: EngineState): EngineState {
  return { ...state, completedIds: [...state.completedIds], concerns: [...state.concerns], exercises: [...state.exercises] };
}

export function step(state: EngineState, event: EngineEvent): StepResult {
  const s = cloneState(state);
  const sp = new Speaker(s);
  if (s.ended) return { state: s, lines: [] };

  switch (event.type) {
    case "start": {
      if (s.started) return { state: s, lines: [] };
      s.started = true;
      const greet = greetingFor(s.config.language);
      sp.say(
        L(`${greet.roman} ${sp.sal.roman}, main Sahara bol rahi hoon.`, `${greet.deva} ${sp.sal.deva}, मैं सहारा बोल रही हूँ।`),
        { pauseAfterMs: 300 },
      );
      ask(s, sp, "consent");
      break;
    }

    case "silence": {
      if (!s.awaiting) break;
      s.silences += 1;
      if (s.silences >= 2) {
        if (s.exercisesDone > 0) s.concerns.push(`${s.exercisesDone} exercise ke baad jawab aana band ho gaya.`);
        sp.say(
          L(
            `Lagta hai abhi baat nahi ho pa rahi. Main baad mein phir koshish karungi. Apna dhyan rakhiye, ${sp.sal.roman}. Namaste.`,
            `लगता है अभी बात नहीं हो पा रही। मैं बाद में फिर कोशिश करूँगी। अपना ध्यान रखिए, ${sp.sal.deva}। नमस्ते।`,
          ),
        );
        end(s, "no_response");
        break;
      }
      sp.say(L(`${sp.sal.roman}, aap wahan hain?`, `${sp.sal.deva}, आप वहाँ हैं?`), { pauseAfterMs: 300 });
      const expect = s.awaiting;
      const misheardBefore = s.misheard;
      ask(s, sp, expect, true);
      s.misheard = misheardBefore;
      break;
    }

    case "hangup": {
      if (event.midExercise && s.awaiting === "feedback" && s.exercisesDone > 0) {
        s.exercisesDone -= 1;
        s.completedIds.pop();
      }
      const allDone = s.exercisesDone >= s.exercises.length && s.exercisesDone > 0;
      if (allDone) end(s, "completed");
      else if (s.exercisesDone > 0) {
        s.concerns.push("Call beech mein kat gaya.");
        end(s, "stopped");
      } else end(s, s.started ? "skipped" : "no_response");
      break;
    }

    case "keypad": {
      if (!s.awaiting) break;
      s.silences = 0;
      s.keypadUsed = true;
      const ans = keypadAnswer(s.awaiting, event.key);
      if (ans === "pain_alert") {
        stopForRedFlag(s, sp, { category: "keypad_pain", term: "keypad 2 (dard)", quote: "Keypad: 2 (dard)" });
      } else if (ans) {
        apply(s, sp, ans, `Keypad: ${event.key}`);
      } else {
        misheard(s, sp);
      }
      break;
    }

    case "utterance": {
      if (!s.awaiting) break;
      s.silences = 0;
      const candidates = [event.text, ...(event.alternatives ?? [])].filter((t) => t && t.trim());
      const includeSharpPain = s.awaiting === "feedback" || s.awaiting === "pain_probe";
      for (const c of candidates) {
        const flag = detectRedFlag(c, { includeSharpPain });
        if (flag) {
          stopForRedFlag(s, sp, flag);
          return { state: s, lines: sp.lines };
        }
      }
      const lowConfidence =
        typeof event.confidence === "number" && event.confidence > 0 && event.confidence < LOW_CONFIDENCE;
      let answer: Answer | null = null;
      if (!lowConfidence) {
        for (const c of candidates) {
          answer = interpret(s.awaiting, c);
          if (answer) break;
        }
      }
      if (answer) {
        apply(s, sp, answer, event.text);
        break;
      }
      // "bas" / "ruko" while we are asking about pain still means "stop the session",
      // not "I didn't understand the question".
      if ((s.awaiting === "pain_before" || s.awaiting === "pain_probe") && candidates.some((c) => matchFeedback(c) === "stop")) {
        gentleStop(s, sp, event.text);
        break;
      }
      misheard(s, sp);
      break;
    }
  }
  return { state: s, lines: sp.lines };
}

/** Plays a scripted conversation through the engine (used for seeding demo data and tests). */
export function runScript(
  config: EngineConfig,
  script: (string | { keypad: string } | { silence: true } | { hangup: true })[],
): { state: EngineState; turns: { speaker: "sahara" | "elder"; text: string; alt?: string }[] } {
  let res = step(createEngine(config), { type: "start" });
  const turns: { speaker: "sahara" | "elder"; text: string; alt?: string }[] = [];
  const push = (lines: SpokenLine[]) =>
    lines.forEach((l) => turns.push({ speaker: "sahara", text: l.text, alt: l.alt }));
  push(res.lines);
  for (const item of script) {
    if (res.state.ended) break;
    if (typeof item === "string") {
      turns.push({ speaker: "elder", text: item });
      res = step(res.state, { type: "utterance", text: item, confidence: 0.9 });
    } else if ("keypad" in item) {
      turns.push({ speaker: "elder", text: `[keypad ${item.keypad}]` });
      res = step(res.state, { type: "keypad", key: item.keypad });
    } else if ("silence" in item) {
      turns.push({ speaker: "elder", text: "[silence]" });
      res = step(res.state, { type: "silence" });
    } else {
      res = step(res.state, { type: "hangup" });
    }
    push(res.lines);
  }
  return { state: res.state, turns };
}

export { PAIN_WORD };
