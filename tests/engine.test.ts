import { describe, expect, it } from "vitest";
import { createEngine, runScript, step, type EngineConfig, type EngineState } from "@/lib/conversation/engine";
import { spokenTime } from "@/lib/conversation/language";
import { buildSummaryMessage } from "@/lib/summary";
import { dateKey } from "@/lib/dates";
import { buildSeedData } from "@/lib/server/seed";
import type { Elder, SessionRecord } from "@/lib/types";

const knee: EngineConfig = {
  salutation: "Papa ji",
  condition: "knee_pain",
  language: "hindi",
  callTime: "07:30",
  quick: true,
  sessionDate: "2026-12-11",
  ledgerConsentGranted: true,
  familyName: "Rohit Prasad",
};
/** Daily readiness gate: no to chest/breath/dizzy and fever/swelling screens. */
const gateOk = ["nahi", "nahi"] as const;

const allText = (r: ReturnType<typeof runScript>) => r.turns.filter((t) => t.speaker === "sahara").map((t) => t.text).join(" | ");

describe("conversation engine", () => {
  it("opens with the greeting, disclosure, and asks for consent", () => {
    const { state, lines } = step(createEngine(knee), { type: "start" });
    expect(lines[0].text).toBe("Namaste Papa ji, main Sahara bol rahi hoon.");
    expect(lines[1].text).toContain("computer awaaz");
    expect(lines[2].text).toBe("Aaj ke 10 minute ki kasrat karein?");
    expect(lines[0].speak).toContain("नमस्ते");
    expect(state.awaiting).toBe("consent");
  });

  it("stops gently when the elder says bas at the pain question", () => {
    const r = runScript(knee, ["haan ji", ...gateOk, "bas"]);
    expect(r.state.status).toBe("stopped");
    expect(r.state.ended).toBe(true);
    expect(allText(r)).toContain("Aaj yahin rok dete hain");
    expect(allText(r)).not.toContain("Maaf kijiye");
  });

  it("still reads 'thoda, bas' as a pain answer", () => {
    const r = runScript(knee, ["haan ji", ...gateOk, "thoda dard bas"]);
    expect(r.state.painBefore).toBe("medium");
    expect(r.state.ended).toBe(false);
  });

  it("runs a full knee session to completion", () => {
    const r = runScript(knee, ["haan ji", ...gateOk, "thoda", "theek hai", "haan", "theek", "koi dard nahi", "kam", "haan"]);
    expect(r.state.status).toBe("completed");
    expect(r.state.painBefore).toBe("medium");
    expect(r.state.painAfter).toBe("low");
    expect(r.state.exercisesDone).toBe(4);
    expect(r.state.completedIds).toEqual(["sit_to_stand", "leg_raise", "ankle_circles", "chair_balance"]);
    expect(r.state.tomorrowConfirmed).toBe(true);
    const text = allText(r);
    expect(text).toContain("Aaj ghutne mein dard kitna hai? Kam, thoda, ya bahut?");
    expect(text).toContain("Ek...");
    expect(text).toContain("Theek laga? Koi dard?");
    expect(text).toContain("Bahut badhiya Papa ji, aaj ka kaam ho gaya!");
    expect(text).toContain("Kal subah saade saat baje phir call karoon?");
  });

  it("adapts the body part and exercises to a hand fracture", () => {
    const r = runScript(
      { ...knee, condition: "hand_fracture", salutation: "Papa" },
      ["ha", ...gateOk, "kam", "ok", "ok", "ok", "ok", "kam", "ji"],
    );
    expect(allText(r)).toContain("Aaj haath mein dard kitna hai?");
    expect(r.state.completedIds).toEqual(["finger_bends", "fist_open_close", "wrist_rotation", "ball_squeeze"]);
  });

  it("switches to the gentle routine when pain is high", () => {
    const r = runScript(knee, ["haan", ...gateOk, "bahut dard hai", "theek", "theek", "theek", "theek", "thoda", "haan"]);
    expect(r.state.routine).toBe("gentle");
    expect(r.state.completedIds[0]).toBe("deep_breathing");
    expect(r.state.status).toBe("completed");
    expect(allText(r)).toContain("halki saans aur stretching");
  });

  it("offers to call back in half an hour on 'abhi nahi'", () => {
    const r = runScript(knee, ["abhi nahi"]);
    expect(r.state.awaiting).toBe("reschedule");
    expect(allText(r)).toContain("Aadhe ghante baad call karoon?");
    expect(runScript(knee, ["abhi nahi", "haan"]).state.status).toBe("rescheduled");
    expect(runScript(knee, ["baad mein", "nahi"]).state.status).toBe("skipped");
  });

  it("stops immediately and flags the family on a red-flag word mid-session", () => {
    const r = runScript(knee, ["haan", ...gateOk, "thoda", "theek hai", "chakkar aa raha hai"]);
    expect(r.state.status).toBe("stopped");
    expect(r.state.redFlag?.category).toBe("dizzy");
    expect(r.state.exercisesDone).toBe(2);
    expect(allText(r)).toContain("Ruk jaiye, baith jaiye. Main ghar walon ko bata rahi hoon.");
    expect(allText(r)).toContain("turant 112 par call kijiye");
    expect(allText(r)).not.toContain("108");
  });

  it("treats 'tees' after an exercise as a red flag", () => {
    const r = runScript(knee, ["haan", ...gateOk, "kam", "tees uth rahi hai"]);
    expect(r.state.redFlag?.category).toBe("sharp_pain");
    expect(r.state.status).toBe("stopped");
  });

  it("asks how bad the pain is when pain is mentioned without a severity", () => {
    const probe = runScript(knee, ["haan", ...gateOk, "kam", "dard hai"]);
    expect(probe.state.awaiting).toBe("pain_probe");
    const severe = runScript(knee, ["haan", ...gateOk, "kam", "dard hai", "bahut"]);
    expect(severe.state.status).toBe("stopped");
    const mild = runScript(knee, ["haan", ...gateOk, "kam", "dard hai", "thoda"]);
    expect(mild.state.awaiting).toBe("feedback");
    expect(mild.state.exerciseIndex).toBe(1);
  });

  it("repeats once more simply, then falls back to the keypad", () => {
    let res = step(createEngine(knee), { type: "start" });
    res = step(res.state, { type: "utterance", text: "hmm kya", confidence: 0.9 });
    expect(res.lines[0].text).toBe("Maaf kijiye, phir se boliye. Haan ya na?");
    expect(res.state.keypadMode).toBe(false);
    res = step(res.state, { type: "utterance", text: "arey", confidence: 0.9 });
    expect(res.state.keypadMode).toBe(true);
    expect(res.lines.map((l) => l.text).join(" ")).toContain("Haan ke liye 1 dabaiye. Na ke liye 2 dabaiye.");
    res = step(res.state, { type: "keypad", key: "1" });
    expect(res.state.awaiting).toBe("gate_q1");
    res = step(res.state, { type: "keypad", key: "2" });
    res = step(res.state, { type: "keypad", key: "2" });
    expect(res.state.awaiting).toBe("pain_before");
    expect(res.state.keypadUsed).toBe(true);
    expect(res.lines.map((l) => l.text).join(" ")).toContain("Kam ke liye 1, thoda ke liye 2, bahut ke liye 3 dabaiye.");
  });

  it("treats low-confidence recognition as misheard", () => {
    let res = step(createEngine(knee), { type: "start" });
    res = step(res.state, { type: "utterance", text: "haan", confidence: 0.2 });
    expect(res.state.awaiting).toBe("consent");
    expect(res.state.misheard).toBe(1);
  });

  it("still acts on a red flag even when recognition confidence is low", () => {
    let res = step(createEngine(knee), { type: "start" });
    res = step(res.state, { type: "utterance", text: "seene mein dard", confidence: 0.2 });
    expect(res.state.redFlag?.category).toBe("chest");
  });

  it("checks in after silence and ends politely after two silences", () => {
    let res = step(createEngine(knee), { type: "start" });
    res = step(res.state, { type: "silence" });
    expect(res.lines[0].text).toBe("Papa ji, aap wahan hain?");
    expect(res.state.ended).toBe(false);
    res = step(res.state, { type: "silence" });
    expect(res.state.ended).toBe(true);
    expect(res.state.status).toBe("no_response");
  });

  it("resets the silence counter when the elder answers", () => {
    let res = step(createEngine(knee), { type: "start" });
    res = step(res.state, { type: "silence" });
    res = step(res.state, { type: "utterance", text: "haan ji", confidence: 0.9 });
    res = step(res.state, { type: "silence" });
    expect(res.state.ended).toBe(false);
  });

  it("stops with alert when elder says seene mein dard mid-exercise", () => {
    const r = runScript(knee, ["haan", ...gateOk, "kam", "seene mein dard"]);
    expect(r.state.redFlag?.category).toBe("chest");
    expect(r.state.status).toBe("stopped");
    expect(allText(r)).toContain("Ruk jaiye");
    expect(allText(r)).toContain("112");
  });

  it("stops on keypad 9 during consent", () => {
    let res = step(createEngine(knee), { type: "start" });
    res = step(res.state, { type: "keypad", key: "9" });
    expect(res.state.ended).toBe(true);
    expect(res.state.status).toBe("stopped");
  });

  it("treats keypad 2 after an exercise as pain and stops", () => {
    let res: { state: EngineState } = runScript(knee, ["haan", ...gateOk, "kam"]);
    res = step(res.state, { type: "keypad", key: "2" });
    expect(res.state.redFlag?.category).toBe("keypad_pain");
    expect(res.state.status).toBe("stopped");
  });

  it("does not count an exercise that was cut off mid-count", () => {
    const r = runScript(knee, ["haan", ...gateOk, "kam"]);
    expect(r.state.exercisesDone).toBe(1);
    const cut = step(r.state, { type: "hangup", midExercise: true });
    expect(cut.state.exercisesDone).toBe(0);
    expect(cut.state.status).toBe("skipped");
    const after = step(r.state, { type: "hangup" });
    expect(after.state.status).toBe("stopped");
  });

  it("speaks Roman text for Hinglish and greets regionally", () => {
    const h = step(createEngine({ ...knee, language: "hinglish" }), { type: "start" });
    expect(h.lines[0].speak).toBe("Namaste Papa ji, main Sahara bol rahi hoon.");
    const p = step(createEngine({ ...knee, language: "punjabi_hindi" }), { type: "start" });
    expect(p.lines[0].text.startsWith("Sat Sri Akal")).toBe(true);
  });
});

describe("spokenTime", () => {
  it("says times the way people do", () => {
    expect(spokenTime("07:30").roman).toBe("saade saat baje");
    expect(spokenTime("08:00").roman).toBe("aath baje");
    expect(spokenTime("06:45").roman).toBe("paune saat baje");
    expect(spokenTime("09:15").roman).toBe("sava nau baje");
    expect(spokenTime("13:30").roman).toBe("dedh baje");
  });
});

describe("family summary", () => {
  const elder: Elder = {
    id: "e1", name: "Ramesh", salutation: "Papa", phone: "+919800000000", language: "hindi", callTime: "07:30",
    condition: "knee_pain", city: "Jamshedpur", familyName: "Vikram", familyRelation: "Beta", familyWhatsapp: "+919811111111",
    updatedAt: "",
  };
  const base: SessionRecord = {
    id: "s1", elderId: "e1", date: "2026-11-27", startedAt: "", endedAt: "", status: "completed", routine: "standard",
    painBefore: "medium", painAfter: "low", exercisesDone: 4, exercisesTotal: 4, exercises: [], redFlag: null,
    concerns: [], tomorrowConfirmed: true, keypadUsed: false, transcript: [], source: "browser",
  };

  it("matches the expected Hinglish wording", () => {
    const msg = buildSummaryMessage(elder, base);
    expect(msg).toContain("Papa ne aaj ka session kiya. 4 mein se 4 exercise.");
    expect(msg).toContain("Dard pehle 'thoda', baad mein 'kam'.");
  });

  it("explains a red-flag stop", () => {
    const msg = buildSummaryMessage(elder, {
      ...base, status: "stopped", exercisesDone: 2, painAfter: null,
      redFlag: { category: "dizzy", term: "chakkar", quote: "chakkar aa raha hai" },
    });
    expect(msg).toContain("session beech mein roka gaya: chakkar (dizziness)");
  });
});

describe("demo seed", () => {
  it("builds two weeks of varied sessions", () => {
    const now = new Date("2026-11-28T03:00:00Z");
    const data = buildSeedData(now);
    const statuses = new Set(data.sessions.map((s) => s.status));
    expect(data.sessions.length).toBeGreaterThanOrEqual(14);
    for (const s of ["completed", "rescheduled", "stopped", "no_response", "skipped"])
      expect(statuses.has(s as never)).toBe(true);
    expect(data.alerts.some((a) => a.severity === "urgent")).toBe(true);
    expect(data.messages.length).toBeGreaterThan(data.sessions.length);
    expect(data.sessions.some((s) => s.date === dateKey(now) && s.status === "completed")).toBe(true);
  });
});
