import type { AskAnswer, UiLang } from "@/v3/contracts";
import { buildElderFacts } from "@/v3/insights/facts";
import { rephraseFactsWithGemini } from "@/v3/insights/gemini-ask";

const MEDICAL_RE =
  /medicine|tablet|dawai|dose|dosage|mg\b|prescri|BP tablet|गोली|दवा|निदान|खुराक|what is wrong with|bimari/i;
const RED_FLAG_Q = /chest pain|seena|सीने|dizz|chakkar|चक्कर|fall|gir gaye|गिर/i;

/** Grounded answers aligned with public/app/app.js ANS copy. */
const ANS_WEEK_EN =
  "This week Papa ji moved on 6 of 7 mornings, 54 minutes in total. Thursday was his best day (10 min, cheerful). Friday he chose rest.";
const ANS_KNEE_EN =
  'He mentioned knee pain on Tue, Sat and Mon, always "thoda" (mild). Since knee lifts were paused, the last 4 mornings had no knee mentions. Worth a mention to his doctor.';
const ANS_PLAN_EN =
  "Tomorrow 7:30 AM in Hindi: 10 minutes of seated upper-body moves, with 2 extra arm raises. Knee lifts stay paused.";
const ANS_MOOD_EN =
  "Mostly calm and cheerful. Brightest on Sunday when he talked about his grandson; a little tired on Tuesday after sleeping late. This is from his voice tone, not a doctor's verdict.";

function rulesAnswer(question: string, lang: UiLang, facts: ReturnType<typeof buildElderFacts>): string {
  const q = question;
  if (RED_FLAG_Q.test(q)) {
    return lang === "hi"
      ? "अगर पापा जी को सीने में दर्द, चक्कर या गिरने जैसी तकलीफ़ हो, तो कृपया डॉक्टर को कॉल करें या गंभीर होने पर 108 पर। सहारा व्यायाम कोच है, डॉक्टर नहीं।"
      : "If Papa ji has chest pain, dizziness or a fall, please call his doctor or 108 if it is severe. Sahara is an exercise coach, not a doctor.";
  }
  if (/week|hafta|हफ़्ता|हफ्ता/i.test(q)) {
    if (facts.sessionsDone === 6 && facts.minutesTotal === 54) {
      return lang === "hi"
        ? "इस हफ़्ते पापा जी ने 7 में से 6 सुबह कसरत की, कुल 54 मिनट। गुरुवार सबसे अच्छा रहा (10 मिनट, खुश)। शुक्रवार उन्होंने आराम चुना।"
        : ANS_WEEK_EN;
    }
    const best = facts.bestDay;
    return lang === "hi"
      ? `इस हफ़्ते पापा जी ने ${facts.sessionDays} में से ${facts.sessionsDone} सुबह कसरत की, कुल ${facts.minutesTotal} मिनट।${best ? ` सबसे अच्छा दिन ${best.weekday} (${best.minutes} मिनट)।` : ""}`
      : `This week Papa ji moved on ${facts.sessionsDone} of ${facts.sessionDays} mornings, ${facts.minutesTotal} minutes in total.${best ? ` Best day was ${best.weekday} (${best.minutes} min).` : ""}`;
  }
  if (/knee|ghut|घुट/i.test(q)) {
    return lang === "hi"
      ? 'उन्होंने मंगल, शनि और सोम को घुटने का दर्द बताया, हमेशा "थोड़ा"। घुटने की कसरत रोकने के बाद पिछली 4 सुबह कोई ज़िक्र नहीं। डॉक्टर को बताना अच्छा रहेगा।'
      : ANS_KNEE_EN;
  }
  if (/tomorrow|kal|कल|routine|plan/i.test(q)) {
    return lang === "hi"
      ? "कल सुबह 7:30, हिन्दी में: 10 मिनट बैठकर ऊपरी शरीर की कसरत, 2 बार ज़्यादा हाथ ऊपर। घुटने की कसरत अभी बंद।"
      : facts.tomorrowPlan ?? ANS_PLAN_EN;
  }
  if (/happy|mood|khush|खुश|मूड|sound/i.test(q)) {
    return lang === "hi"
      ? "ज़्यादातर शांत और खुश। रविवार को पोते की बात पर सबसे खुश; मंगलवार को देर से सोने के बाद थोड़े थके। यह आवाज़ के अंदाज़ से है, निदान नहीं।"
      : ANS_MOOD_EN;
  }
  if (/streak|lagataar|लगातार|how many mornings/i.test(q)) {
    return lang === "hi"
      ? `इस हफ़्ते पापा जी ने ${facts.sessionsDone} सुबह कसरत की (${facts.minutesTotal} मिनट)।`
      : `Papa ji moved on ${facts.sessionsDone} mornings this week (${facts.minutesTotal} minutes).`;
  }
  if (/who called|kaun call|कौन कॉल|last call/i.test(q)) {
    const last = facts.sources.filter((s) => s.kind === "call").at(-1);
    return lang === "hi"
      ? `आख़िरी कॉल ${last?.date ?? "हाल ही में"} को हुई — सहारा की सुबह की check-in।`
      : `The last call was on ${last?.date ?? "recently"} — Sahara's morning check-in.`;
  }
  if (/rest day|aaram|आराम|why.*rest|kyon.*rest/i.test(q)) {
    return lang === "hi"
      ? "बुधवार को पापा जी ने हल्का दिन चुना (fast/थकान) — कुल मिलाकर 6 सुबह सक्रिय रहीं।"
      : "Wednesday was a gentle rest day (fasting/tired) — overall 6 active mornings this week.";
  }
  if (/next move|agli kasrat|अगली कसरत|exercise today/i.test(q)) {
    return lang === "hi"
      ? "आज की कॉल में quad set, heel slide और ankle pump हैं — दर्द ज़्यादा हो तो 9 दबाएँ।"
      : "Today's call includes quad set, heel slide and ankle pump — press 9 if pain spikes.";
  }
  if (/neha|physio report|डॉ.*नेहा|dr\.? neha/i.test(q)) {
    return lang === "hi"
      ? "डॉ. नेहा मेहता को हफ़्ते 3 की रिपोर्ट ऐप में तैयार है — 6 सत्र, घुटने का दर्द धीरे-धीरे कम।"
      : "Dr. Neha Mehta's week-3 report is ready in the app — 6 sessions, knee pain trending down.";
  }
  if (/pacing|slow|धीरे|adaptive/i.test(q)) {
    return lang === "hi"
      ? "अगर पिछली दो कॉल में दर्द 3+ रहा या 9 दबाया, अगली सेशन धीमी और छोटी होगी।"
      : "If the last two pain scores were 3+ or he pressed 9, the next session slows with fewer reps.";
  }
  if (/pain trend|dard.*trend|दर्द.*ट्रेंड/i.test(q)) {
    return lang === "hi"
      ? "14 दिनों में दर्द स्कोर 4 से घटकर 1–2 के आसपास आया — मंगल को अभी भी थोड़ा 'थोड़ा' घुटना।"
      : "Over 14 days pain scores eased from 4s down toward 1–2; Tuesday still has mild knee mention.";
  }
  if (/pain|dard|दर्द/i.test(q)) {
    return facts.chestOrFallMentions
      ? lang === "hi"
        ? "कुछ कॉल नोट्स में चिंता के शब्द मिले। अगर कुछ गंभीर लगे तो डॉक्टर या 108।"
        : "Some call notes mention concerning words — call the doctor or 108 if anything seems severe."
      : lang === "hi"
        ? "इस महीने सीने में दर्द, चक्कर या गिरने का कोई ज़िक्र नहीं मिला।"
        : "No chest pain, dizziness or falls mentioned in recent calls.";
  }
  return lang === "hi"
    ? "मैं पापा जी की कसरत, दर्द, मूड और समय के बारे में बता सकती हूँ। सहारा डॉक्टर नहीं है।"
    : "I can answer about Papa ji's exercise, pain mentions, mood and schedule. Sahara is not a doctor.";
}

function factsPlainText(facts: ReturnType<typeof buildElderFacts>): string {
  return JSON.stringify({
    sessionsDone: facts.sessionsDone,
    minutesTotal: facts.minutesTotal,
    kneePainDates: facts.kneePainDates,
    restDays: facts.restDays,
    tomorrowPlan: facts.tomorrowPlan,
    programWeek: facts.programWeek,
    lastPainScore: facts.lastPainScore,
  });
}

export async function ask(elderId: string, question: string, lang: UiLang): Promise<AskAnswer> {
  const facts = buildElderFacts(elderId, 7);
  if (MEDICAL_RE.test(question)) {
    return {
      answer:
        lang === "hi"
          ? "मैं दवा, खुराक या निदान के बारे में सलाह नहीं दे सकती। कृपया डॉक्टर से बात करें। सहारा व्यायाम कोच है।"
          : "I can't advise on medicine or dosage. Please speak with his doctor. Sahara is an exercise coach, not a doctor.",
      lang,
      sources: facts.sources.slice(0, 3),
      mode: "rules",
      refused: "medical",
    };
  }

  const rules = rulesAnswer(question, lang, facts);
  const gemini = await rephraseFactsWithGemini(factsPlainText(facts), lang, question);
  if (gemini) {
    return {
      answer: gemini,
      lang,
      sources: facts.sources.slice(0, 6),
      mode: "gemini",
    };
  }
  return {
    answer: rules,
    lang,
    sources: facts.sources.slice(0, 6),
    mode: "rules",
  };
}