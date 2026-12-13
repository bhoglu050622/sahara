import type { Condition, ElderLimits, Language, PainLevel, RedFlag, RedFlagCategory, Routine, SessionStatus } from "@/lib/types";
import { languageToLocale, speakForLocale, t, type Locale } from "@/lib/content";
import { routineFor, skippedForLimits, type Bilingual, type Exercise } from "./exercises";
import { resolveElderLimits } from "./limits";
import { detect, detectStopUtterance, safetyToRedFlag } from "./safety/detect";
import {
  matchFeedback,
  matchPain,
  matchPainSeverity,
  matchYesNo,
  type Feedback,
  type YesNo,
} from "./intents";
import {
  bodyPartForLocale,
  countWordForLocale,
  exerciseForLocale,
  greetingForLocale,
  ordinalForLocale,
  praiseForLocale,
  salutationFor,
  tomorrowPhrases,
} from "@/lib/content/terms";

export type Expect =
  | "consent_ledger"
  | "consent"
  | "reschedule"
  | "gate_fall"
  | "gate_q1"
  | "gate_q2"
  | "pain_before"
  | "feedback"
  | "pain_probe"
  | "pain_after"
  | "confirm_tomorrow"
  | "safety_confirm";

export interface EngineConfig {
  salutation: string;
  condition: Condition;
  language: Language;
  /** Content-pack locale; defaults from `language`. */
  locale?: Locale;
  callTime: string;
  /** Fewer repetitions per exercise, for demos. */
  quick?: boolean;
  limits?: ElderLimits;
  /** ISO date (YYYY-MM-DD) for weekly fall gate; defaults to today UTC. */
  sessionDate?: string;
  /** When false, the first-call consent ledger runs before today's exercise. */
  ledgerConsentGranted?: boolean;
  /** Family member name for the ledger script ({family}). */
  familyName?: string;
}

export interface SpokenLine {
  /** Roman (Hinglish) text shown in the transcript. */
  text: string;
  /** Devanagari text, shown as a subtitle. */
  alt: string;
  /** What the speech synthesiser should read. */
  speak: string;
  /** Content pack id for pre-rendered `/clips/<locale>/<promptId>.mp3`. */
  promptId?: string;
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
  pendingSafety: RedFlag | null;
  safetyReturnExpect: Expect | null;
  concerns: string[];
  tomorrowConfirmed: boolean | null;
  gateRetried: boolean;
  /** Outcome of this call's consent-ledger interaction (if any). */
  ledgerOutcome: "granted" | "declined" | "revoked" | null;
  routineSummaries: boolean;
  ledgerEvidence: string[];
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

const YES_NO_EXPECTS: Expect[] = [
  "consent_ledger",
  "consent",
  "reschedule",
  "gate_fall",
  "gate_q1",
  "gate_q2",
  "confirm_tomorrow",
  "safety_confirm",
];
const GATE_EXPECTS: Expect[] = ["gate_fall", "gate_q1", "gate_q2"];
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

function sessionDateKey(config: EngineConfig): string {
  if (config.sessionDate && /^\d{4}-\d{2}-\d{2}$/.test(config.sessionDate)) return config.sessionDate;
  return new Date().toISOString().slice(0, 10);
}

function isMonday(dateKey: string): boolean {
  return new Date(`${dateKey}T12:00:00Z`).getUTCDay() === 1;
}

function elderLimits(config: EngineConfig): ElderLimits {
  return resolveElderLimits(config.condition, config.limits);
}

function refreshExercises(s: EngineState) {
  s.exercises = routineFor(s.config.condition, s.routine, elderLimits(s.config));
}

export function createEngine(config: EngineConfig): EngineState {
  const withDate = { ...config, sessionDate: sessionDateKey(config) };
  return {
    config: withDate,
    started: false,
    awaiting: null,
    ended: false,
    status: null,
    routine: "standard",
    exercises: routineFor(withDate.condition, "standard", elderLimits(withDate)),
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
    pendingSafety: null,
    safetyReturnExpect: null,
    concerns: [],
    tomorrowConfirmed: null,
    gateRetried: false,
    ledgerOutcome: null,
    routineSummaries: true,
    ledgerEvidence: [],
  };
}

function familyParams(config: EngineConfig): Record<string, string> {
  const family = config.familyName?.trim() || "parivar";
  return { family, familyDeva: family };
}

function matchPrivacyOptOut(raw: string): boolean {
  const t = raw.toLowerCase();
  return t.includes("mat batana") || t.includes("mat batao") || t.includes("मत बताना") || t.includes("मत बताओ");
}

function matchRevokePhrase(raw: string): boolean {
  const t = raw.toLowerCase();
  return (
    t.includes("ab phone mat karna") ||
    t.includes("ab phone mat kar") ||
    t.includes("phone mat karna") ||
    t.includes("call mat karna") ||
    t.includes("अब फ़ोन मत करना") ||
    t.includes("अब फोन मत करना") ||
    t.includes("कॉल मत करना")
  );
}

const GATE_UNSURE = [
  "pata nahi",
  "pakka nahi",
  "yaad nahi",
  "not sure",
  "unsure",
  "shayad",
  "maybe",
  "पता नहीं",
  "याद नहीं",
];

function matchGateUnsure(raw: string): boolean {
  const text = ` ${raw.toLowerCase().trim()} `;
  return GATE_UNSURE.some((p) => text.includes(` ${p} `) || raw.toLowerCase().includes(p));
}

function beginReadinessGate(s: EngineState, sp: Speaker) {
  s.gateRetried = false;
  if (isMonday(sessionDateKey(s.config))) ask(s, sp, "gate_fall");
  else ask(s, sp, "gate_q1");
}

function gateSymptomCategory(s: EngineState, quote: string): RedFlagCategory {
  const locale = callLocale(s);
  const m = detect(quote, [], locale, { includeSharpPain: false, includeTier2: false });
  if (m && (m.category === "chest" || m.category === "breath" || m.category === "dizzy")) return m.category;
  return "breath";
}

function stopReadinessSymptoms(s: EngineState, sp: Speaker, quote: string) {
  const category = gateSymptomCategory(s, quote);
  stopForRedFlag(s, sp, { category, term: "readiness gate", quote, tier: 1 });
  s.concerns.push("Aaj readiness gate par seene/saans/chakkar bataya.");
}

function skipExerciseToday(s: EngineState, sp: Speaker, reason: string) {
  s.concerns.push(reason);
  sp.sayId("response.gate_skip_rest", { sal: sp.sal.roman, salDeva: sp.sal.deva }, { pauseAfterMs: 400 });
  end(s, "skipped");
}

function proceedToPainBefore(s: EngineState, sp: Speaker) {
  s.gateRetried = false;
  ask(s, sp, "pain_before");
}

function treatGateYes(s: EngineState, sp: Speaker, expect: Expect, quote: string) {
  if (expect === "gate_fall") {
    stopForRedFlag(s, sp, { category: "fall", term: "weekly fall gate", quote, tier: 1 });
    s.concerns.push("Pichhle hafte girne ya girne jaisa laga bataya.");
    return;
  }
  if (expect === "gate_q1") {
    stopReadinessSymptoms(s, sp, quote || "haan");
    return;
  }
  skipExerciseToday(s, sp, "Aaj bukhar, sujan ya nayi chot batayi — kasrat skip.");
}

function callLocale(s: EngineState): Locale {
  return s.config.locale ?? languageToLocale(s.config.language);
}

function runSafetyOnText(
  s: EngineState,
  sp: Speaker,
  raw: string,
  alternatives: string[],
  includeSharpPain: boolean,
): boolean {
  const locale = callLocale(s);
  if (detectStopUtterance(raw)) {
    gentleStop(s, sp, raw);
    return true;
  }
  const match = detect(raw, alternatives, locale, { includeSharpPain, includeTier2: true });
  if (!match) return false;
  const flag: RedFlag = { ...safetyToRedFlag(match), tier: match.tier, needsConfirm: match.needsConfirm };
  if (match.needsConfirm) {
    s.pendingSafety = flag;
    s.safetyReturnExpect = s.awaiting;
    askSafetyConfirm(s, sp);
    return true;
  }
  if (match.tier === 1) {
    stopForRedFlag(s, sp, flag);
    return true;
  }
  if (match.tier === 2 && includeSharpPain && match.category === "sharp_pain") {
    stopForRedFlag(s, sp, flag);
    return true;
  }
  if (match.tier === 2) {
    s.pendingSafety = flag;
    s.safetyReturnExpect = s.awaiting;
    askSafetyConfirm(s, sp, true);
    return true;
  }
  return false;
}

function askSafetyConfirm(s: EngineState, sp: Speaker, tier2 = false) {
  s.awaiting = "safety_confirm";
  sp.sayId(tier2 ? "question.gate_q1.short" : "question.gate_q1", {}, { pauseAfterMs: 250 });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Builds a line from the locale content pack. */
class Speaker {
  readonly lines: SpokenLine[] = [];
  constructor(private readonly s: EngineState) {}

  private locale(): Locale {
    return this.s.config.locale ?? languageToLocale(this.s.config.language);
  }

  get sal(): Bilingual {
    return salutationFor(this.locale(), this.s.config.salutation);
  }

  sayId(id: string, params: Record<string, string> = {}, opts: Partial<Omit<SpokenLine, "text" | "alt" | "speak">> = {}) {
    const loc = this.locale();
    const line = t(loc, id, params);
    this.lines.push({
      text: line.roman,
      alt: line.deva,
      speak: speakForLocale(line, loc),
      promptId: id,
      kind: opts.kind ?? "speech",
      pauseAfterMs: opts.pauseAfterMs ?? 350,
      count: opts.count,
      exercise: opts.exercise,
    });
  }

  /** Exercise instructions stay in the bilingual exercise catalog for hi golden paths. */
  say(line: Bilingual, opts: Partial<Omit<SpokenLine, "text" | "alt" | "speak">> = {}) {
    const loc = this.locale();
    this.lines.push({
      text: line.roman,
      alt: line.deva,
      speak: speakForLocale(line, loc),
      promptId: undefined,
      kind: opts.kind ?? "speech",
      pauseAfterMs: opts.pauseAfterMs ?? 350,
      count: opts.count,
      exercise: opts.exercise,
    });
  }
}

function bodyPart(s: EngineState): Bilingual {
  return bodyPartForLocale(callLocale(s), s.config.condition);
}

function partParams(s: EngineState): Record<string, string> {
  const p = bodyPart(s);
  return { bodyPart: p.roman, bodyPartDeva: p.deva };
}

function tomorrowTime(s: EngineState): Bilingual {
  const t = tomorrowPhrases(callLocale(s), s.config.callTime);
  return { roman: t.timePhrase, deva: t.timePhraseDeva };
}

function timeParams(s: EngineState): Record<string, string> {
  const t = tomorrowPhrases(callLocale(s), s.config.callTime);
  return { timePhrase: t.timePhrase, timePhraseDeva: t.timePhraseDeva };
}

function questionId(expect: Expect, short: boolean): string {
  if (expect === "consent_ledger") return short ? "question.consent.ledger.short" : "question.consent.ledger";
  if (expect === "consent" && short) return "question.consent.short";
  if (short && GATE_EXPECTS.includes(expect)) return `question.${expect}.short`;
  return `question.${expect}`;
}

function ask(s: EngineState, sp: Speaker, expect: Expect, short = false) {
  s.awaiting = expect;
  s.misheard = 0;
  const params =
    expect === "pain_before" || expect === "pain_after"
      ? partParams(s)
      : expect === "confirm_tomorrow"
        ? {
            timeCap: capitalize(tomorrowPhrases(callLocale(s), s.config.callTime).timeCap),
            timeDevaSuffix: tomorrowPhrases(callLocale(s), s.config.callTime).timeDevaSuffix,
          }
        : {};
  sp.sayId(questionId(expect, short), params, { pauseAfterMs: 200 });
  if (s.keypadMode) sp.sayId(`keypad.${expectKind(expect)}`, {}, { pauseAfterMs: 200 });
}

function end(s: EngineState, status: SessionStatus) {
  s.status = status;
  s.awaiting = null;
  s.ended = true;
}

function startExercise(s: EngineState, sp: Speaker) {
  const base = s.exercises[s.exerciseIndex];
  const loc = callLocale(s);
  const ex = exerciseForLocale(loc, base.id) ?? base;
  const total = s.exercises.length;
  const isLast = s.exerciseIndex === total - 1;
  const ordinal = ordinalForLocale(loc, s.exerciseIndex, isLast);
  sp.sayId("exercise.intro", {
    ordinal: ordinal.roman,
    ordinalDeva: ordinal.deva,
    exName: ex.name.roman,
    exNameDeva: ex.name.deva,
  }, { pauseAfterMs: 400, exercise: { index: s.exerciseIndex, total, name: ex.name.roman, english: ex.english } });
  sp.say(ex.instruction, { pauseAfterMs: 600 });
  const maxReps = elderLimits(s.config).maxReps ?? ex.count;
  const n = Math.min(s.config.quick ? ex.quickCount : ex.count, maxReps);
  if (ex.unit === "seconds") {
    const w = countWordForLocale(loc, n);
    sp.sayId("exercise.count_seconds", { countLabel: w.roman.toLowerCase(), countLabelDeva: w.deva }, { pauseAfterMs: 700 });
  } else {
    sp.sayId("exercise.count_reps", {}, { pauseAfterMs: 700 });
  }
  const gap = s.config.quick ? 450 : ex.unit === "seconds" ? 650 : 1100;
  for (let k = 1; k <= n; k++) {
    const w = countWordForLocale(loc, k);
    sp.sayId("count.tick", { word: w.roman, wordDeva: w.deva }, {
      kind: "count",
      pauseAfterMs: gap,
      count: { value: k, total: n, unit: ex.unit },
    });
  }
  sp.sayId("praise.shabash", {}, { pauseAfterMs: 400 });
  s.exercisesDone += 1;
  s.completedIds.push(ex.id);
  ask(s, sp, "feedback");
}

function nextOrClose(s: EngineState, sp: Speaker) {
  if (s.exerciseIndex < s.exercises.length - 1) {
    s.exerciseIndex += 1;
    sp.sayId("transition.next", {}, { pauseAfterMs: 500 });
    startExercise(s, sp);
    return;
  }
  const praise = praiseForLocale(callLocale(s));
  sp.sayId("session.complete", {
    praise: praise.roman,
    praiseDeva: praise.deva,
    sal: sp.sal.roman,
    salDeva: sp.sal.deva,
  }, { pauseAfterMs: 500 });
  ask(s, sp, "pain_after");
}

function stopForRedFlag(s: EngineState, sp: Speaker, flag: RedFlag) {
  s.redFlag = flag;
  sp.sayId("alert.stop_now", {}, { kind: "alert", pauseAfterMs: 500 });
  sp.sayId("alert.stop_rest", {}, { kind: "alert", pauseAfterMs: 300 });
  const afterExercises = s.awaiting === "pain_after" || s.awaiting === "confirm_tomorrow";
  end(s, afterExercises ? "completed" : "stopped");
}

function gentleStop(s: EngineState, sp: Speaker, quote: string) {
  s.concerns.push(`Session beech mein roka: "${quote}"`);
  sp.sayId("gentle.user_stop", { sal: sp.sal.roman, salDeva: sp.sal.deva });
  end(s, "stopped");
}

function misheard(s: EngineState, sp: Speaker) {
  const expect = s.awaiting!;
  s.misheard += 1;
  if (s.misheard === 1 && !s.keypadMode) {
    sp.sayId(`retry.${expectKind(expect)}`, {}, { pauseAfterMs: 200 });
    return;
  }
  s.keypadMode = true;
  sp.sayId("response.ok", {}, { pauseAfterMs: 200 });
  sp.sayId(`keypad.${expectKind(expect)}`, {}, { pauseAfterMs: 200 });
}

type Answer =
  | { kind: "yesno"; value: YesNo }
  | { kind: "pain"; value: PainLevel }
  | { kind: "feedback"; value: Feedback }
  | { kind: "probe"; value: "mild" | "severe" };

function interpret(expect: Expect, text: string, locale: Locale = "hi"): Answer | null {
  switch (expectKind(expect)) {
    case "yesno": {
      const v = matchYesNo(text, locale);
      return v ? { kind: "yesno", value: v } : null;
    }
    case "pain": {
      const v = matchPain(text, locale);
      return v ? { kind: "pain", value: v } : null;
    }
    case "feedback": {
      const v = matchFeedback(text, locale);
      return v ? { kind: "feedback", value: v } : null;
    }
    case "probe": {
      const v = matchPainSeverity(text, locale);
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
    case "gate_fall": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "yes") treatGateYes(s, sp, "gate_fall", quote);
      else {
        s.gateRetried = false;
        ask(s, sp, "gate_q1");
      }
      return;
    }
    case "gate_q1": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "yes") treatGateYes(s, sp, "gate_q1", quote);
      else {
        s.gateRetried = false;
        ask(s, sp, "gate_q2");
      }
      return;
    }
    case "gate_q2": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "yes") treatGateYes(s, sp, "gate_q2", quote);
      else proceedToPainBefore(s, sp);
      return;
    }
    case "consent_ledger": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "yes") {
        s.ledgerOutcome = "granted";
        s.ledgerEvidence.push("consent_ledger:yes");
        sp.sayId("response.consent.ledger.yes", {}, { pauseAfterMs: 300 });
        ask(s, sp, "consent");
      } else {
        s.ledgerOutcome = "declined";
        s.ledgerEvidence.push(`consent_ledger:${answer.value}`);
        sp.sayId("response.consent.ledger.no", {}, { pauseAfterMs: 300 });
        end(s, "stopped");
      }
      return;
    }
    case "consent": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "yes") {
        sp.sayId("response.great", {}, { pauseAfterMs: 250 });
        beginReadinessGate(s, sp);
      } else {
        sp.sayId("response.ok", {}, { pauseAfterMs: 250 });
        ask(s, sp, "reschedule");
      }
      return;
    }
    case "reschedule": {
      if (answer.kind !== "yesno") return;
      if (answer.value === "no") {
        sp.sayId("response.reschedule_skip", timeParams(s));
        end(s, "skipped");
      } else {
        sp.sayId("response.reschedule_half", { sal: sp.sal.roman, salDeva: sp.sal.deva });
        end(s, "rescheduled");
      }
      return;
    }
    case "pain_before": {
      if (answer.kind !== "pain") return;
      s.painBefore = answer.value;
      refreshExercises(s);
      if (answer.value === "high") {
        s.routine = "gentle";
        refreshExercises(s);
        s.concerns.push("Shuru mein dard 'bahut' tha, isliye halki saans aur stretching karayi.");
        sp.sayId("response.gentle_routine", {}, { pauseAfterMs: 500 });
      } else if (answer.value === "medium") {
        sp.sayId("response.slow_pace", {}, { pauseAfterMs: 500 });
      } else {
        sp.sayId("response.pain_low_good", {}, { pauseAfterMs: 500 });
      }
      const limits = elderLimits(s.config);
      for (const omitted of skippedForLimits(s.config.condition, s.routine, limits)) {
        s.concerns.push(`Limit ke kaaran aaj ${omitted.english} nahi.`);
        sp.sayId("response.limit_omitted", {
          move: omitted.name.roman,
          moveDeva: omitted.name.deva,
        }, { pauseAfterMs: 250 });
      }
      sp.sayId("response.four_moves", {}, { pauseAfterMs: 500 });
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
          sp.sayId("response.slower_next", {}, { pauseAfterMs: 400 });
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
      sp.sayId("response.slower_next", {}, { pauseAfterMs: 400 });
      nextOrClose(s, sp);
      return;
    }
    case "pain_after": {
      if (answer.kind !== "pain") return;
      s.painAfter = answer.value;
      if (answer.value === "high") {
        s.concerns.push("Session ke baad dard 'bahut' bataya.");
        sp.sayId("response.pain_after_rest", {}, { pauseAfterMs: 400 });
      } else if (answer.value === "medium") {
        sp.sayId("response.pain_after_ok", {}, { pauseAfterMs: 400 });
      } else {
        sp.sayId("response.pain_after_good", {}, { pauseAfterMs: 400 });
      }
      ask(s, sp, "confirm_tomorrow");
      return;
    }
    case "safety_confirm": {
      if (answer.kind !== "yesno") return;
      const pending = s.pendingSafety;
      const resume = s.safetyReturnExpect;
      s.pendingSafety = null;
      s.safetyReturnExpect = null;
      if (answer.value === "yes" && pending) {
        stopForRedFlag(s, sp, pending);
        return;
      }
      if (resume) {
        s.awaiting = resume;
        sp.sayId("response.ok", {}, { pauseAfterMs: 200 });
      }
      return;
    }
    case "confirm_tomorrow": {
      if (answer.kind !== "yesno") return;
      const tm = tomorrowTime(s);
      if (answer.value === "no") {
        s.tomorrowConfirmed = false;
        sp.sayId("response.tomorrow_change");
      } else {
        s.tomorrowConfirmed = true;
        sp.sayId("response.tomorrow_yes", {
          timeCap: capitalize(tm.roman),
          timeDevaClause: tomorrowPhrases(callLocale(s), s.config.callTime).timeDevaClause,
        });
      }
      end(s, "completed");
      return;
    }
  }
}

function cloneState(state: EngineState): EngineState {
  return {
    ...state,
    completedIds: [...state.completedIds],
    concerns: [...state.concerns],
    exercises: [...state.exercises],
    pendingSafety: state.pendingSafety ? { ...state.pendingSafety } : null,
    ledgerEvidence: [...state.ledgerEvidence],
  };
}

export function step(state: EngineState, event: EngineEvent): StepResult {
  const s = cloneState(state);
  const sp = new Speaker(s);
  if (s.ended) return { state: s, lines: [] };

  switch (event.type) {
    case "start": {
      if (s.started) return { state: s, lines: [] };
      s.started = true;
      const greet = greetingForLocale(callLocale(s));
      sp.sayId("greeting.open", {
        greet: greet.roman,
        greetDeva: greet.deva,
        sal: sp.sal.roman,
        salDeva: sp.sal.deva,
      }, { pauseAfterMs: 300 });
      sp.sayId("disclosure.short", {}, { pauseAfterMs: 300 });
      if (!s.config.ledgerConsentGranted) {
        sp.sayId("consent.ledger.intro", familyParams(s.config), { pauseAfterMs: 400 });
        ask(s, sp, "consent_ledger");
      } else {
        ask(s, sp, "consent");
      }
      break;
    }

    case "silence": {
      if (!s.awaiting) break;
      s.silences += 1;
      if (s.silences >= 2) {
        if (s.exercisesDone > 0) s.concerns.push(`${s.exercisesDone} exercise ke baad jawab aana band ho gaya.`);
        sp.sayId("silence.goodbye", { sal: sp.sal.roman, salDeva: sp.sal.deva });
        end(s, "no_response");
        break;
      }
      sp.sayId("silence.are_you_there", { sal: sp.sal.roman, salDeva: sp.sal.deva }, { pauseAfterMs: 300 });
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
      s.silences = 0;
      if (event.key === "0" && s.started && !s.ended) {
        s.keypadUsed = true;
        s.ledgerOutcome = "revoked";
        s.ledgerEvidence.push("keypad:0");
        sp.sayId("response.consent.revoked", {}, { pauseAfterMs: 300 });
        end(s, "stopped");
        break;
      }
      if (event.key === "9") {
        s.keypadUsed = true;
        gentleStop(s, sp, "Keypad: 9 (rukna)");
        break;
      }
      if (!s.awaiting) break;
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
      if (s.started && !s.ended && matchRevokePhrase(event.text)) {
        s.ledgerOutcome = "revoked";
        s.ledgerEvidence.push(`revoke:${event.text.slice(0, 80)}`);
        sp.sayId("response.consent.revoked", {}, { pauseAfterMs: 300 });
        end(s, "stopped");
        break;
      }
      if (!s.awaiting) break;
      s.silences = 0;
      if (s.awaiting === "consent_ledger" && matchPrivacyOptOut(event.text)) {
        s.routineSummaries = false;
        s.ledgerEvidence.push("privacy:routine_off");
        sp.sayId("response.consent.privacy", {}, { pauseAfterMs: 250 });
      }
      const candidates = [event.text, ...(event.alternatives ?? [])].filter((t) => t && t.trim());
      const includeSharpPain = s.awaiting === "feedback" || s.awaiting === "pain_probe";
      if (s.awaiting && GATE_EXPECTS.includes(s.awaiting) && matchGateUnsure(event.text)) {
        if (!s.gateRetried) {
          s.gateRetried = true;
          sp.sayId("response.gate_unsure_retry", {}, { pauseAfterMs: 200 });
          ask(s, sp, s.awaiting, true);
          break;
        }
        treatGateYes(s, sp, s.awaiting, event.text);
        break;
      }
      if (runSafetyOnText(s, sp, event.text, event.alternatives ?? [], includeSharpPain)) {
        return { state: s, lines: sp.lines };
      }
      const lowConfidence =
        typeof event.confidence === "number" && event.confidence > 0 && event.confidence < LOW_CONFIDENCE;
      let answer: Answer | null = null;
      if (!lowConfidence) {
        for (const c of candidates) {
          answer = interpret(s.awaiting, c, callLocale(s));
          if (answer) break;
        }
      }
      if (answer) {
        apply(s, sp, answer, event.text);
        break;
      }
      if ((s.awaiting === "pain_before" || s.awaiting === "pain_probe") && candidates.some((c) => matchFeedback(c, callLocale(s)) === "stop")) {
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
): { state: EngineState; turns: { speaker: "sahara" | "elder"; text: string; alt?: string; speak?: string }[] } {
  let res = step(createEngine(config), { type: "start" });
  const turns: { speaker: "sahara" | "elder"; text: string; alt?: string; speak?: string }[] = [];
  const push = (lines: SpokenLine[]) =>
    lines.forEach((l) => turns.push({ speaker: "sahara", text: l.text, alt: l.alt, speak: l.speak }));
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