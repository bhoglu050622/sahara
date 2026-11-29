import { scenarioById, type DemoScenarioId } from "@/lib/conversation/demo-scenarios";
import { createEngine, step, type EngineConfig, type EngineEvent, type EngineState } from "@/lib/conversation/engine";
import type { InputVia, TranscriptLine } from "@/lib/types";

export type TourChapterId = "problem" | "call" | "safety" | "family" | "dashboard" | "proof";
export type TourPane = "all" | "phone" | "whatsapp" | "dashboard";

export interface TourChapter {
  id: TourChapterId;
  title: string;
  titleHi: string;
  caption: string;
  captionHi: string;
  pane: TourPane;
}

export const PROBLEM_STAT = {
  value: "~149 million",
  text: "Indians are 60 or older",
  source: "UNFPA India Ageing Report 2023",
};

export const TOUR_CHAPTERS: TourChapter[] = [
  {
    id: "problem",
    title: "The problem",
    titleHi: "समस्या",
    caption: `${PROBLEM_STAT.value} ${PROBLEM_STAT.text}. Many, like Taya ji in Jamshedpur, have knee pain and a doctor's advice to exercise daily — while their children work far away. Nobody is there to guide the routine or notice when something feels wrong.`,
    captionHi: "बच्चे दूर हैं, और रोज़ की कसरत कराने वाला कोई नहीं।",
    pane: "all",
  },
  {
    id: "call",
    title: "Sahara calls",
    titleHi: "सहारा की कॉल",
    caption: "7:30 AM. Sahara rings Taya ji's ordinary phone and speaks Hindi. It asks about pain first, then counts every rep aloud and checks in after each exercise.",
    captionHi: "सहारा हिंदी में कॉल करती है, पहले दर्द पूछती है, फिर गिनती करवाती है।",
    pane: "phone",
  },
  {
    id: "safety",
    title: "Safety stop",
    titleHi: "सुरक्षा रुकावट",
    caption: "Taya ji says “chakkar aa raha hai” (I feel dizzy). Sahara stops at once and asks him to sit down. It is a coach, not a doctor: it never diagnoses, it escalates to family.",
    captionHi: "चक्कर की बात सुनते ही सहारा कसरत रोक देती है और परिवार को बताती है।",
    pane: "phone",
  },
  {
    id: "family",
    title: "Family alerted",
    titleHi: "परिवार को सूचना",
    caption: "Seconds later Rohit, posted in Udhampur, gets an urgent WhatsApp alert, then the daily summary. One tap replies: “Main abhi call kar raha hoon.”",
    captionHi: "रोहित को तुरंत व्हाट्सऐप पर अलर्ट मिलता है।",
    pane: "whatsapp",
  },
  {
    id: "dashboard",
    title: "Dashboard updates",
    titleHi: "डैशबोर्ड",
    caption: "The family dashboard logs the stopped session with the exact quote, and Rohit's reply marks the alert as handled.",
    captionHi: "डैशबोर्ड पर सत्र और अलर्ट दोनों दर्ज होते हैं।",
    pane: "dashboard",
  },
  {
    id: "proof",
    title: "Proof, no keys",
    titleHi: "बिना चाबी के सबूत",
    caption: "No API keys are set. Mock providers record the exact request Twilio, Exotel, Meta WhatsApp and OpenAI would receive — here is the one just “sent”. Add keys to .env and the same code goes live.",
    captionHi: "बिना API key के भी, हर कॉल और मैसेज का असली पेलोड यहाँ दिखता है।",
    pane: "dashboard",
  },
];

export const TOUR_TIMING = {
  problem: 10_000,
  ring: 2_000,
  elderReply: 1_100,
  countLine: 500,
  minLine: 1_000,
  maxLine: 2_400,
  msPerChar: 32,
  hangup: 1_500,
  alertToSummary: 2_600,
  typing: 2_000,
  afterReply: 2_400,
  dashboard: 9_000,
  proof: 14_000,
} as const;

export type TourCallFrame =
  | { kind: "sahara"; delayMs: number; chapter: TourChapterId; line: TranscriptLine; alert: boolean; isCount: boolean }
  | { kind: "elder"; delayMs: number; chapter: TourChapterId; line: TranscriptLine; redFlag: boolean };

export interface TourCallPlan {
  frames: TourCallFrame[];
  finalState: EngineState;
  callMs: number;
}

export function saharaLineDelay(text: string, isCount: boolean): number {
  if (isCount) return TOUR_TIMING.countLine;
  return Math.min(TOUR_TIMING.maxLine, Math.max(TOUR_TIMING.minLine, text.length * TOUR_TIMING.msPerChar));
}

/** Runs a judge-demo scenario through the real engine and turns it into timed frames for the tour. */
export function planTourCall(config: EngineConfig, scenarioId: DemoScenarioId = "red-flag"): TourCallPlan {
  const scenario = scenarioById(scenarioId);
  if (!scenario) throw new Error(`Unknown scenario ${scenarioId}`);
  const frames: TourCallFrame[] = [];
  let at = 0;
  let chapter: TourChapterId = "call";

  const pushSahara = (res: ReturnType<typeof step>) => {
    for (const l of res.lines) {
      const isCount = l.kind === "count";
      const delayMs = saharaLineDelay(l.text, isCount);
      at += delayMs;
      frames.push({
        kind: "sahara",
        delayMs,
        chapter,
        alert: l.kind === "alert",
        isCount,
        line: { speaker: "sahara", text: l.text, alt: l.alt, at },
      });
    }
  };

  let res = step(createEngine({ ...config, quick: true }), { type: "start" });
  pushSahara(res);
  for (const turn of scenario.turns) {
    if (res.state.ended) break;
    const event = turn.event as EngineEvent;
    const next = step(res.state, event);
    const redFlag = Boolean(next.state.redFlag) && !res.state.redFlag;
    if (redFlag) chapter = "safety";
    at += TOUR_TIMING.elderReply;
    frames.push({
      kind: "elder",
      delayMs: TOUR_TIMING.elderReply,
      chapter,
      redFlag,
      line: { speaker: "elder", text: turn.displayText, at, via: turn.via as InputVia, confidence: turn.confidence },
    });
    res = next;
    pushSahara(res);
  }
  return { frames, finalState: res.state, callMs: at };
}

export function tourTotalMs(plan: TourCallPlan): number {
  const t = TOUR_TIMING;
  return t.problem + t.ring + plan.callMs + t.hangup + t.alertToSummary + t.typing + t.afterReply + t.dashboard + t.proof;
}

/** Body for POST /api/sessions, same shape the call screen sends. */
export function sessionPayload(state: EngineState, transcript: TranscriptLine[], startedAt: Date, endedAt: Date) {
  return {
    status: state.status ?? "no_response",
    routine: state.routine,
    painBefore: state.painBefore,
    painAfter: state.painAfter,
    exercisesDone: state.exercisesDone,
    exercisesTotal: state.exercises.length,
    exercises: state.completedIds,
    redFlag: state.redFlag,
    concerns: state.concerns,
    tomorrowConfirmed: state.tomorrowConfirmed,
    keypadUsed: state.keypadUsed,
    transcript,
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
  };
}
