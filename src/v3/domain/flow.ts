import { COUNT_WORDS } from "@/lib/conversation/exercises";
import {
  CALM_CHECK_DELAY_MS,
  DEFAULT_PAIN_RULES,
  KEYS,
  type CallPlan,
  type CallStepKind,
  type Digit,
  type FlowInput,
  type FlowOutput,
  type FlowState,
  type MoodSignal,
  type PainScore,
  type PromptId,
  type SayItem,
} from "@/v3/contracts";
import { applyPain, memoryDigitsForPlan } from "@/v3/domain/plan";
import { exercisePromptId, renderPrompt } from "@/v3/domain/prompts";
import { classifySpeech } from "@/v3/domain/safety";
import { speechToDigit } from "@/v3/domain/speech-intent";

type BFlowState = FlowState & {
  subStep?: number;
  silenceTries?: number;
  feelDigit?: 1 | 2 | 3;
  medIndex?: number;
  orientationDone?: boolean;
  digitBuffer?: string;
  exerciseCue?: boolean;
};

function asFlow(s: BFlowState): FlowState {
  return s as FlowState;
}

function say(promptId: PromptId, plan: CallPlan, params?: Record<string, string | number>): SayItem {
  return { promptId, text: renderPrompt(promptId, plan.lang, params), params };
}

function baseState(plan: CallPlan, callId: string): BFlowState {
  return {
    callId,
    plan,
    phase: "in_session",
    stepIndex: 0,
    exerciseIndex: 0,
    rep: 0,
    expect: "yes_no",
    calmTries: 0,
    subStep: 0,
    silenceTries: 0,
    exerciseCue: true,
  };
}

function ended(callId: string, plan: CallPlan, stopReason: FlowState["stopReason"]): FlowState {
  return asFlow({
    callId,
    plan,
    phase: "ended",
    stepIndex: 0,
    exerciseIndex: 0,
    rep: 0,
    expect: "none",
    calmTries: 0,
    stopReason,
  });
}

function handleStop(s: BFlowState, via: "keypad" | "voice"): FlowOutput {
  return {
    next: asFlow({
      ...s,
      phase: "stopped",
      stopReason: via === "keypad" ? "keypad_9" : "voice_stop",
      expect: "none",
      calmTries: 0,
    }),
    say: [
      say("v3.stop", s.plan),
      say("v3.in30", s.plan),
    ],
    expect: "none",
    events: [{ kind: via === "keypad" ? "stop.keypad" : "stop.voice" }],
    timers: [{ name: "calm_check", ms: CALM_CHECK_DELAY_MS }],
    hangup: false,
  };
}

function handleRedFlag(s: BFlowState, key: string): FlowOutput {
  return {
    next: asFlow({ ...s, phase: "red_flag", stopReason: "red_flag", expect: "none" }),
    say: [say("v3.redflag", s.plan), say("v3.redflag.108", s.plan)],
    expect: "none",
    events: [
      { kind: "redflag.detected", data: { key } },
      { kind: "alert.raised", data: { severity: "urgent", reason: key } },
    ],
    timers: [],
    hangup: true,
  };
}

function currentStep(s: BFlowState): CallStepKind | undefined {
  return s.plan.steps[s.stepIndex];
}

function advanceStep(s: BFlowState): BFlowState {
  return { ...s, stepIndex: s.stepIndex + 1, subStep: 0, silenceTries: 0, rep: 0, exerciseIndex: 0, expect: "yes_no" };
}

function activeExercise(s: BFlowState) {
  return s.plan.exercises[s.exerciseIndex];
}

function countWord(n: number, lang: BFlowState["plan"]["lang"]): string {
  const row = COUNT_WORDS[n - 1];
  if (!row) return String(n);
  if (lang === "hi") return row.deva;
  return row.roman;
}

export function startFlow(plan: CallPlan, callId: string): FlowOutput {
  const state = baseState(plan, callId);
  return {
    next: asFlow(state),
    say: [say("v3.greet", plan), say("v3.ready", plan)],
    expect: "yes_no",
    events: [{ kind: "call.answered" }],
    timers: [],
    hangup: false,
  };
}

function withTimeout(
  s: BFlowState,
  output: FlowOutput,
  onRetry: () => FlowOutput,
  onGiveUp: () => FlowOutput,
): FlowOutput {
  const tries = (s.silenceTries ?? 0) + 1;
  if (tries >= 2) return onGiveUp();
  return {
    ...onRetry(),
    next: asFlow({ ...(output.next as BFlowState), silenceTries: tries }),
  };
}

function stepKindOutput(s: BFlowState): FlowOutput | null {
  const step = currentStep(s);
  const plan = s.plan;
  if (!step) {
    return {
      next: ended(s.callId, plan, s.stopReason),
      say: [say("v3.done", plan), say("v3.tomorrow", plan)],
      expect: "none",
      events: [{ kind: "call.ended", data: { stopReason: s.stopReason ?? "completed" } }],
      timers: [],
      hangup: true,
    };
  }

  switch (step) {
    case "greeting":
      return {
        next: asFlow(advanceStep(s)),
        say: [],
        expect: "yes_no",
        events: [{ kind: "step.completed", data: { step } }],
        timers: [],
        hangup: false,
      };
    case "consent":
      if ((s.subStep ?? 0) === 0) {
        return {
          next: asFlow({ ...s, subStep: 1, expect: "yes_no" }),
          say: [say("v3.consent", plan)],
          expect: "yes_no",
          events: [{ kind: "step.started", data: { step } }],
          timers: [],
          hangup: false,
        };
      }
      return null;
    case "family_voice_note":
      return {
        next: asFlow(advanceStep(s)),
        say: [say("v3.voicenote.intro", plan, { name: "Rohit" })],
        expect: "any",
        events: [{ kind: "voicenote.played" }, { kind: "step.completed", data: { step } }],
        timers: [],
        hangup: false,
      };
    case "context_line": {
      const codes = plan.adjustments.map((a) => a.code);
      const pid: PromptId = codes.includes("festival_wish")
        ? "v3.context.festival"
        : codes.includes("bad_air_indoor")
          ? "v3.context.bad_air"
          : codes.includes("heat_gentle")
            ? "v3.context.heat"
            : "v3.context.fast";
      return {
        next: asFlow(advanceStep(s)),
        say: [say(pid, plan)],
        expect: "any",
        events: [{ kind: "step.completed", data: { step } }],
        timers: [],
        hangup: false,
      };
    }
    case "feel_check":
      if ((s.subStep ?? 0) === 0) {
        return {
          next: asFlow({ ...s, subStep: 1, expect: "feel_1_3" }),
          say: [say("v3.feel", plan)],
          expect: "feel_1_3",
          events: [{ kind: "step.started", data: { step } }],
          timers: [],
          hangup: false,
        };
      }
      return null;
    case "pain_score":
      if ((s.subStep ?? 0) === 0) {
        const intro: SayItem[] =
          plan.source === "program" ? [say("v3.plan.intro", plan, { week: 3 })] : [];
        return {
          next: asFlow({ ...s, subStep: 1, expect: "pain_1_5" }),
          say: [...intro, say("v3.pain.ask", plan)],
          expect: "pain_1_5",
          events: [{ kind: "step.started", data: { step } }],
          timers: [],
          hangup: false,
        };
      }
      return null;
    case "exercise": {
      const ex = activeExercise(s);
      if (!ex) {
        return {
          next: asFlow(advanceStep(s)),
          say: [],
          expect: "yes_no",
          events: [{ kind: "step.completed", data: { step } }],
          timers: [],
          hangup: false,
        };
      }
      if (s.exerciseCue) {
        const pid = exercisePromptId(ex.exerciseId);
        return {
          next: asFlow({ ...s, exerciseCue: false, rep: 0, expect: "any" }),
          say: [say(pid, plan)],
          expect: "any",
          events: [{ kind: "step.started", data: { step, exerciseId: ex.exerciseId } }],
          timers: [],
          hangup: false,
        };
      }
      if (s.rep < ex.reps) {
        const nextRep = s.rep + 1;
        return {
          next: asFlow({ ...s, rep: nextRep }),
          say: [{ promptId: `v3.count.${nextRep}`, text: countWord(nextRep, plan.lang) }],
          expect: "any",
          events: [],
          timers: [],
          hangup: false,
        };
      }
      return {
        next: asFlow({ ...s, exerciseCue: true, rep: 0, expect: "yes_no" }),
        say: [say("v3.good", plan)],
        expect: "yes_no",
        events: [],
        timers: [],
        hangup: false,
      };
    }
    case "medicine_check": {
      const idx = s.medIndex ?? 0;
      const medId = plan.medicineIds[idx];
      if (!medId) {
        return {
          next: asFlow(advanceStep(s)),
          say: [],
          expect: "yes_no",
          events: [{ kind: "step.completed", data: { step } }],
          timers: [],
          hangup: false,
        };
      }
      return {
        next: asFlow({ ...s, medIndex: idx, expect: "yes_no" }),
        say: [say("v3.medicine.ask", plan, { medicine: medId })],
        expect: "yes_no",
        events: [{ kind: "step.started", data: { step, medicineId: medId } }],
        timers: [],
        hangup: false,
      };
    }
    case "memory_check": {
      const digits = s.memoryDigits ?? memoryDigitsForPlan(plan);
      if (!s.memoryDigits) {
        return {
          next: asFlow({ ...s, memoryDigits: digits, expect: "digits_3", digitBuffer: "" }),
          say: [say("v3.memory.say_digits", plan, { digits }), say("v3.memory.recall", plan)],
          expect: "digits_3",
          events: [{ kind: "step.started", data: { step } }],
          timers: [],
          hangup: false,
        };
      }
      if (!s.orientationDone) {
        return {
          next: asFlow({ ...s, orientationDone: true, expect: "yes_no" }),
          say: [say("v3.memory.orientation", plan)],
          expect: "yes_no",
          events: [],
          timers: [],
          hangup: false,
        };
      }
      return {
        next: asFlow(advanceStep(s)),
        say: [],
        expect: "yes_no",
        events: [{ kind: "step.completed", data: { step } }],
        timers: [],
        hangup: false,
      };
    }
    case "closing":
      return {
        next: ended(s.callId, plan, s.stopReason),
        say:
          plan.source === "program"
            ? [say("v3.physio.done", plan), say("v3.tomorrow", plan)]
            : [say("v3.done", plan), say("v3.tomorrow", plan)],
        expect: "none",
        events: [{ kind: "step.completed", data: { step } }, { kind: "call.ended", data: {} }],
        timers: [],
        hangup: true,
      };
    default:
      return null;
  }
}

function runStep(s: BFlowState): FlowOutput {
  const out = stepKindOutput(s);
  if (out) return out;
  return {
    next: asFlow(s),
    say: [],
    expect: s.expect,
    events: [],
    timers: [],
    hangup: false,
  };
}

export function stepFlow(state: FlowState, input: FlowInput): FlowOutput {
  const s = state as BFlowState;

  if (input.type === "hangup" && s.phase !== "ended") {
    return {
      next: ended(s.callId, s.plan, "hangup"),
      say: [],
      expect: "none",
      events: [{ kind: "call.ended", data: { stopReason: "hangup" } }],
      timers: [],
      hangup: true,
    };
  }

  if (s.phase === "ended") {
    return { next: asFlow(s), say: [], expect: "none", events: [], timers: [], hangup: false };
  }

  if (input.type === "speech" && input.final) {
    const c = classifySpeech(input.text, s.plan.lang);
    if (c.redFlag) return handleRedFlag(s, c.redFlag.key);
    if (c.stop) return handleStop(s, "voice");
  }

  // Phone callers answer out loud: map final speech to the digit the step expects
  // ("haan"/"ठीक है" -> 1, "nahi" -> 2, "teen" -> 3). Unrecognised speech gets a
  // re-prompt instead of silence.
  if (input.type === "speech" && input.final && (s.phase === "in_session" || s.phase === "calm_check")) {
    const digit = speechToDigit(input.text, s.expect);
    if (digit) return stepFlow(state, { type: "dtmf", digit });
    if (s.phase === "in_session" && s.expect !== "none") {
      const again = runStep(s);
      return { ...again, say: [say("v3.repeat", s.plan), ...again.say] };
    }
  }

  if (input.type === "dtmf" && input.digit === KEYS.STOP) {
    return handleStop(s, "keypad");
  }

  if (input.type === "dtmf" && input.digit === KEYS.FAMILY) {
    return {
      next: asFlow(s),
      say: [say("v3.family.connect", s.plan)],
      expect: s.expect,
      events: [{ kind: "input.dtmf", data: { digit: "0" } }],
      timers: [],
      hangup: false,
    };
  }

  if (s.phase === "stopped" && input.type === "timer" && input.name === "calm_check") {
    return {
      next: asFlow({ ...s, phase: "calm_check", expect: "yes_no", calmTries: 0 }),
      say: [say("v3.calm.check", s.plan)],
      expect: "yes_no",
      events: [{ kind: "calm.started" }],
      timers: [],
      hangup: false,
    };
  }

  if (s.phase === "calm_check") {
    if (input.type === "timeout") {
      const tries = s.calmTries + 1;
      if (tries >= 2) {
        return {
          next: ended(s.callId, s.plan, s.stopReason ?? "keypad_9"),
          say: [say("v3.calm.callingSon", s.plan)],
          expect: "none",
          events: [
            { kind: "calm.result", data: { result: "no_response" } },
            { kind: "alert.raised", data: { severity: "urgent" } },
          ],
          timers: [],
          hangup: true,
        };
      }
      return {
        next: asFlow({ ...s, calmTries: tries }),
        say: [say("v3.calm.check", s.plan)],
        expect: "yes_no",
        events: [],
        timers: [],
        hangup: false,
      };
    }
    if (input.type === "dtmf" && input.digit === KEYS.YES) {
      return {
        next: ended(s.callId, s.plan, s.stopReason ?? "keypad_9"),
        say: [say("v3.calm.thanks", s.plan)],
        expect: "none",
        events: [{ kind: "calm.result", data: { result: "fine" } }, { kind: "call.ended", data: {} }],
        timers: [],
        hangup: true,
      };
    }
    if (input.type === "dtmf" && input.digit === KEYS.NO) {
      return {
        next: ended(s.callId, s.plan, s.stopReason ?? "keypad_9"),
        say: [say("v3.calm.callingSon", s.plan)],
        expect: "none",
        events: [
          { kind: "calm.result", data: { result: "not_fine" } },
          { kind: "alert.raised", data: { severity: "urgent" } },
          { kind: "call.ended", data: {} },
        ],
        timers: [],
        hangup: true,
      };
    }
  }

  if (s.phase === "red_flag") {
    return {
      next: ended(s.callId, s.plan, "red_flag"),
      say: [],
      expect: "none",
      events: [{ kind: "call.ended", data: { stopReason: "red_flag" } }],
      timers: [],
      hangup: true,
    };
  }

  if (input.type === "timeout" && s.phase === "in_session") {
    return withTimeout(
      s,
      runStep(s),
      () => runStep({ ...s, silenceTries: (s.silenceTries ?? 0) + 1 }),
      () => {
        const step = currentStep(s);
        if (step === "consent" || step === "feel_check" || step === "pain_score") {
          return {
            next: ended(s.callId, s.plan, "no_answer" as never),
            say: [say("v3.tomorrow", s.plan)],
            expect: "none",
            events: [{ kind: "call.ended", data: { stopReason: "no_answer" } }],
            timers: [],
            hangup: true,
          };
        }
        return runStep(advanceStep(s));
      },
    );
  }

  if (s.phase !== "in_session") {
    return { next: asFlow(s), say: [], expect: s.expect, events: [], timers: [], hangup: false };
  }

  const step = currentStep(s);

  if (step === "greeting" && input.type === "dtmf" && input.digit === KEYS.YES) {
    return runStep(advanceStep(s));
  }

  if (step === "consent" && input.type === "dtmf") {
    if (input.digit === KEYS.YES || input.digit === KEYS.NO) {
      const next = advanceStep({ ...s, subStep: 0 });
      return {
        next: asFlow(next),
        say: [say("v3.sit", s.plan)],
        expect: "yes_no",
        events: [{ kind: "step.completed", data: { step } }],
        timers: [],
        hangup: false,
      };
    }
  }

  if (step === "feel_check" && (s.subStep ?? 0) === 0 && input.type === "dtmf" && input.digit === KEYS.YES) {
    return {
      next: asFlow({ ...s, subStep: 1, expect: "feel_1_3" }),
      say: [say("v3.feel", s.plan)],
      expect: "feel_1_3",
      events: [{ kind: "step.started", data: { step } }],
      timers: [],
      hangup: false,
    };
  }

  if (step === "feel_check" && (s.subStep ?? 0) >= 1 && input.type === "dtmf") {
    const d = input.digit as Digit;
    if (d === "1" || d === "2" || d === "3") {
      const digit = Number.parseInt(d, 10) as 1 | 2 | 3;
      if (digit === 2) {
        return {
          next: ended(s.callId, s.plan, "tired_rest"),
          say: [say("v3.rest", s.plan), say("v3.tomorrow", s.plan)],
          expect: "none",
          events: [{ kind: "call.ended", data: { stopReason: "tired_rest" } }],
          timers: [],
          hangup: true,
        };
      }
      const events: FlowOutput["events"] = [{ kind: "step.completed", data: { step, feel: digit } }];
      if (digit === 3) events.push({ kind: "alert.raised", data: { severity: "info", reason: "unwell" } });
      const nextPlan =
        digit === 3
          ? { ...s.plan, exercises: s.plan.exercises.map((e) => ({ ...e, paceFactor: 0.85 })) }
          : s.plan;
      return runStep({
        ...advanceStep({ ...s, plan: nextPlan, feelDigit: digit }),
        subStep: 0,
      });
    }
  }

  if (step === "pain_score" && input.type === "dtmf") {
    const d = input.digit;
    if (d >= "1" && d <= "5") {
      const score = Number.parseInt(d, 10) as PainScore["score"];
      const { plan: adjusted, changed } = applyPain(s.plan, score, DEFAULT_PAIN_RULES);
      const events: FlowOutput["events"] = [{ kind: "pain.scored", data: { score } }];
      if (changed) events.push({ kind: "plan.adjusted", data: { score } });
      if (score === 5) {
        events.push({ kind: "alert.raised", data: { severity: "urgent", reason: "pain_cancel" } });
        return {
          next: ended(s.callId, adjusted, "pain_cancel"),
          say: [say("v3.pain.cancel", s.plan)],
          expect: "none",
          events,
          timers: [],
          hangup: true,
        };
      }
      const sayLines =
        score >= DEFAULT_PAIN_RULES.slowAt
          ? [say("v3.pain.slow", s.plan)]
          : [say("v3.pain.ok", s.plan)];
      const nextState = advanceStep({ ...s, plan: adjusted, painScore: score, subStep: 0 });
      const continued = runStep(nextState);
      return {
        ...continued,
        say: [...sayLines, ...continued.say],
        events: [...events, ...continued.events],
      };
    }
  }

  if (step === "exercise" && (input.type === "timeout" || input.type === "answered")) {
    const ex = activeExercise(s);
    if (ex && !s.exerciseCue) {
      return runStep(s);
    }
  }

  if (step === "exercise" && input.type === "dtmf") {
    const ex = activeExercise(s);
    if (input.digit === KEYS.NO && ex) {
      return {
        next: asFlow({
          ...s,
          exerciseIndex: s.exerciseIndex + 1,
          rep: 0,
          exerciseCue: true,
        }),
        say: [say("v3.skip", s.plan)],
        expect: "any",
        events: [{ kind: "input.dtmf", data: { digit: "2", skipped: ex.exerciseId } }],
        timers: [],
        hangup: false,
      };
    }
    if (input.digit === KEYS.REPEAT && ex) {
      return {
        next: asFlow({ ...s, exerciseCue: true }),
        say: [say("v3.repeat", s.plan), say(exercisePromptId(ex.exerciseId), s.plan)],
        expect: "any",
        events: [{ kind: "input.dtmf", data: { digit: "3" } }],
        timers: [],
        hangup: false,
      };
    }
    if (input.digit === KEYS.YES && ex && s.rep >= ex.reps && !s.exerciseCue) {
      const nextIdx = s.exerciseIndex + 1;
      if (nextIdx >= s.plan.exercises.length) {
        return runStep(advanceStep({ ...s, exerciseIndex: nextIdx, exerciseCue: true }));
      }
      return {
        next: asFlow({ ...s, exerciseIndex: nextIdx, rep: 0, exerciseCue: true }),
        say: [],
        expect: "any",
        events: [{ kind: "step.completed", data: { exerciseId: ex.exerciseId } }],
        timers: [],
        hangup: false,
      };
    }
    if (input.digit === KEYS.YES && ex && s.exerciseCue) {
      return runStep({ ...s, exerciseCue: false });
    }
    if (!s.exerciseCue && s.rep < (ex?.reps ?? 0) && input.digit === KEYS.YES) {
      return runStep({ ...s, rep: s.rep + 1 });
    }
  }

  if (step === "medicine_check" && (input.type === "dtmf" || input.type === "timeout")) {
    const idx = s.medIndex ?? 0;
    const medId = s.plan.medicineIds[idx];
    let taken: boolean | null = true;
    if (input.type === "timeout") taken = null;
    else if (input.digit === KEYS.NO) taken = false;
    else if (input.digit !== KEYS.YES) return { next: asFlow(s), say: [], expect: s.expect, events: [], timers: [], hangup: false };

    const nextIdx = idx + 1;
    const events: FlowOutput["events"] = [{ kind: "medicine.ack", data: { medicineId: medId, taken } }];
    if (nextIdx >= s.plan.medicineIds.length) {
      return {
        ...runStep(advanceStep({ ...s, medIndex: nextIdx })),
        events,
      };
    }
    return {
      next: asFlow({ ...s, medIndex: nextIdx, silenceTries: 0 }),
      say: [say("v3.medicine.ask", s.plan, { medicine: s.plan.medicineIds[nextIdx]! })],
      expect: "yes_no",
      events,
      timers: [],
      hangup: false,
    };
  }

  if (step === "memory_check" && s.expect === "digits_3" && input.type === "dtmf") {
    const buf = (s.digitBuffer ?? "") + input.digit;
    if (buf.length < 3) {
      return { next: asFlow({ ...s, digitBuffer: buf }), say: [], expect: "digits_3", events: [], timers: [], hangup: false };
    }
    return {
      next: asFlow({ ...s, digitBuffer: buf, orientationDone: false }),
      say: [say("v3.memory.orientation", s.plan)],
      expect: "yes_no",
      events: [],
      timers: [],
      hangup: false,
    };
  }

  if (step === "memory_check" && s.orientationDone === false && input.type === "dtmf") {
    const orient = input.digit === KEYS.YES ? 1 : 0;
    const digitScore =
      (s.digitBuffer ?? "") === (s.memoryDigits ?? "")
        ? 3
        : (s.digitBuffer ?? "").split("").filter((c, i) => c === (s.memoryDigits ?? "")[i]).length;
    const total = Math.min(4, digitScore + orient) as 0 | 1 | 2 | 3 | 4;
    return {
      ...runStep(advanceStep({ ...s, orientationDone: true })),
      events: [{ kind: "memory.result", data: { score: total } }],
    };
  }

  if (step === "family_voice_note" || step === "context_line") {
    if (input.type === "dtmf" && input.digit === KEYS.YES) {
      return runStep(advanceStep(s));
    }
  }

  if (step === "greeting" && input.type === "answered") {
    return runStep(s);
  }

  return { next: s, say: [], expect: s.expect, events: [], timers: [], hangup: false };
}

/** Voice tone heuristic — an estimate only, not medical advice. */
export function moodFrom(input: {
  feelDigit?: 1 | 2 | 3;
  wordsPerSec?: number;
  rmsDb?: number;
  pauseRatio?: number;
}): Pick<MoodSignal, "mood" | "energy" | "basis"> {
  const basis: MoodSignal["basis"] = [];
  let mood: MoodSignal["mood"] = "calm";
  let energy: MoodSignal["energy"] = "ok";

  if (input.feelDigit !== undefined) {
    basis.push("keypad");
    if (input.feelDigit === 1) {
      mood = "bright";
      energy = "high";
    } else if (input.feelDigit === 2) {
      mood = "calm";
      energy = "low";
    } else {
      mood = "low";
      energy = "low";
    }
  }
  if (input.wordsPerSec !== undefined) {
    basis.push("voice_rate");
    if (input.wordsPerSec < 1.2) energy = "low";
    else if (input.wordsPerSec > 2.2) energy = "high";
  }
  if (input.rmsDb !== undefined) {
    basis.push("voice_energy");
    if (input.rmsDb < -35) mood = "low";
    else if (input.rmsDb > -20) mood = "bright";
  }
  if (input.pauseRatio !== undefined && input.pauseRatio > 0.45) {
    energy = "low";
  }

  return { mood, energy, basis };
}