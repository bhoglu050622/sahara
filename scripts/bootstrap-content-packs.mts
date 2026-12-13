/**
 * One-off generator for WP-04 locale prompts (idempotent). Run: npx tsx scripts/bootstrap-content-packs.mts
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), "content");
const hi = JSON.parse(readFileSync(join(ROOT, "hi", "prompts.json"), "utf8")) as Record<
  string,
  { display: string; spoken: string }
>;

const reviewed = ["hi", "hi-Latn", "en-IN"] as const;

function statusFor(locale: string) {
  const reviewedAt = "2026-12-10";
  if (reviewed.includes(locale as (typeof reviewed)[number])) {
    return { status: "reviewed", reviewer: "Aman", reviewedAt };
  }
  return { status: "draft", reviewer: undefined, reviewedAt: undefined };
}

function hiLatn(): Record<string, { display: string; spoken: string }> {
  const out: Record<string, { display: string; spoken: string }> = {};
  for (const [id, entry] of Object.entries(hi)) {
    const line = entry.display;
    out[id] = { display: line, spoken: line };
  }
  return out;
}

const en: Record<string, { display: string; spoken: string }> = {
  "greeting.open": {
    display: "{greet} {sal}, I am Sahara.",
    spoken: "{greet} {sal}, I am Sahara.",
  },
  "question.consent": { display: "Shall we do ten minutes of exercise today?", spoken: "Shall we do ten minutes of exercise today?" },
  "question.consent.short": { display: "Exercise today? Yes or no?", spoken: "Exercise today? Yes or no?" },
  "question.reschedule": { display: "Shall I call back in half an hour?", spoken: "Shall I call back in half an hour?" },
  "question.pain_before": {
    display: "How much {bodyPart} pain today? Low, some, or a lot?",
    spoken: "How much {bodyPart} pain today? Low, some, or a lot?",
  },
  "question.feedback": { display: "Was that okay? Any pain?", spoken: "Was that okay? Any pain?" },
  "question.pain_probe": { display: "A little pain or a lot?", spoken: "A little pain or a lot?" },
  "question.pain_after": {
    display: "Now how is {bodyPart} pain? Low, some, or a lot?",
    spoken: "Now how is {bodyPart} pain? Low, some, or a lot?",
  },
  "question.confirm_tomorrow": { display: "{timeCap} shall I call again?", spoken: "{timeDevaSuffix}" },
  "retry.yesno": { display: "Sorry, please say again. Yes or no?", spoken: "Sorry, please say again. Yes or no?" },
  "retry.pain": { display: "Sorry, again please. Low, some, or a lot?", spoken: "Sorry, again please. Low, some, or a lot?" },
  "retry.feedback": { display: "Sorry, again. Fine or pain?", spoken: "Sorry, again. Fine or pain?" },
  "retry.probe": { display: "Sorry, again. A little or a lot?", spoken: "Sorry, again. A little or a lot?" },
  "keypad.yesno": { display: "Press 1 for yes. Press 2 for no.", spoken: "Press 1 for yes. Press 2 for no." },
  "keypad.pain": { display: "Press 1 low, 2 some, 3 a lot.", spoken: "Press 1 low, 2 some, 3 a lot." },
  "keypad.feedback": { display: "Press 1 if fine. Press 2 if pain.", spoken: "Press 1 if fine. Press 2 if pain." },
  "keypad.probe": { display: "Press 1 for a little. Press 2 for a lot.", spoken: "Press 1 for a little. Press 2 for a lot." },
  "exercise.intro": { display: "{ordinal} move: {exName}.", spoken: "{ordinal} move: {exName}." },
  "exercise.count_seconds": {
    display: "I will count to {countLabel}. Begin when ready.",
    spoken: "I will count to {countLabel}. Begin when ready.",
  },
  "exercise.count_reps": { display: "I will count. Begin when ready.", spoken: "I will count. Begin when ready." },
  "count.tick": { display: "{word}...", spoken: "{word}..." },
  "praise.shabash": { display: "Well done!", spoken: "Well done!" },
  "transition.next": { display: "Good. Next move.", spoken: "Good. Next move." },
  "session.complete": {
    display: "{praise} {sal}, you finished today!",
    spoken: "{praise} {sal}, you finished today!",
  },
  "alert.stop_now": {
    display: "Please stop and sit. I am telling your family.",
    spoken: "Please stop and sit. I am telling your family.",
  },
  "alert.stop_rest": {
    display: "Rest seated. We stop here. If worse, call one one two now.",
    spoken: "Rest seated. We stop here. If worse, call one one two now.",
  },
  "gentle.user_stop": {
    display: "No worry, {sal}. We stop here. Rest and drink water. I will tell family. Goodbye.",
    spoken: "No worry, {sal}. We stop here. Rest and drink water. I will tell family. Goodbye.",
  },
  "response.great": { display: "Very good!", spoken: "Very good!" },
  "response.ok": { display: "No worry.", spoken: "No worry." },
  "response.reschedule_skip": {
    display: "Fine, I will call {timePhrase}. Take care. Goodbye.",
    spoken: "Fine, I will call {timePhrase}. Take care. Goodbye.",
  },
  "response.reschedule_half": {
    display: "Fine {sal}, I will call in half an hour. Goodbye.",
    spoken: "Fine {sal}, I will call in half an hour. Goodbye.",
  },
  "response.gentle_routine": {
    display: "No worry. Today only light breathing and stretching.",
    spoken: "No worry. Today only light breathing and stretching.",
  },
  "response.slow_pace": { display: "Fine, we will go slowly today.", spoken: "Fine, we will go slowly today." },
  "response.pain_low_good": { display: "Glad to hear that.", spoken: "Glad to hear that." },
  "response.four_moves": { display: "Today there are four easy moves.", spoken: "Today there are four easy moves." },
  "response.slower_next": { display: "Fine, next move even slower.", spoken: "Fine, next move even slower." },
  "response.pain_after_rest": { display: "Please rest. I will tell your family.", spoken: "Please rest. I will tell your family." },
  "response.pain_after_ok": { display: "Fine. Rest a little.", spoken: "Fine. Rest a little." },
  "response.pain_after_good": { display: "That is good to hear.", spoken: "That is good to hear." },
  "response.tomorrow_change": {
    display: "No worry. I will ask family to change the time. Take care. Goodbye!",
    spoken: "No worry. I will ask family to change the time. Take care. Goodbye!",
  },
  "response.tomorrow_yes": {
    display: "Good. {timeCap} we will talk. Take care. Goodbye!",
    spoken: "Good. {timeDevaClause} Take care. Goodbye!",
  },
  "silence.are_you_there": { display: "{sal}, are you there?", spoken: "{sal}, are you there?" },
  "silence.goodbye": {
    display: "I cannot reach you now. I will try later. Take care, {sal}. Goodbye.",
    spoken: "I cannot reach you now. I will try later. Take care, {sal}. Goodbye.",
  },
};

/** Native spoken lines; display stays Roman hint for family UI. */
const drafts: Record<string, Record<string, { display: string; spoken: string }>> = {
  pa: mkDraft({
    "question.consent": ["Ajj di kasrat karie?", "ਅੱਜ ਦੀ ਕਸਰਤ ਕਰੀਏ?"],
    "alert.stop_now": ["Ruko, baith jao. Main parivar nu dassan.", "ਰੁਕੋ, ਬੈਠ ਜਾਓ। ਮੈਂ ਪਰਿਵਾਰ ਨੂੰ ਦੱਸਾਂ।"],
    "praise.shabash": ["Shabash!", "ਸ਼ਾਬਾਸ਼!"],
  }),
  bn: mkDraft({
    "question.consent": ["Aaj ki kasrat korben?", "আজ কি কসরত করবেন?"],
    "alert.stop_now": ["Thamen, boshen. Ami paribar ke janachchi.", "থামেন, বসুন। আমি পরিবারকে জানাচ্ছি।"],
    "praise.shabash": ["Shabash!", "শাবাস!"],
  }),
  mr: mkDraft({
    "question.consent": ["Aaj kasrat karu ka?", "आज कसरत करू का?"],
    "alert.stop_now": ["Thamba, basa. Mi gharat laav sangte.", "थांबा, बसा. मी घरात लावां सांगते."],
    "praise.shabash": ["Shabash!", "शाबास!"],
  }),
  te: mkDraft({
    "question.consent": ["Eroju vyayamam cheyyala?", "ఈరోజు వ్యాయామం చేయాలా?"],
    "alert.stop_now": ["Aapandi, koorchoandi. Kutumbam ki cheptanu.", "ఆపండి, కూర్చోండి. కుటుంబానికి చెప్తాను."],
    "praise.shabash": ["Shabash!", "శాబాస్!"],
  }),
  ta: mkDraft({
    "question.consent": ["Indru exercise pannalama?", "இன்று exercise பண்ணலாமா?"],
    "alert.stop_now": ["Niruthunga, ukkarunga. Kudumbathukku solren.", "நிறுத்துங்க, உட்காருங்க. குடும்பத்துக்கு சொல்றேன்."],
    "praise.shabash": ["Shabash!", "செம்மை!"],
  }),
  gu: mkDraft({
    "question.consent": ["Aaje kasrat kariye?", "આજે કસરત કરીએ?"],
    "alert.stop_now": ["Thodo, betho. Hu parivar ne kav chhu.", "થોભો, બેસો. હું પરિવારને કહું છું."],
    "praise.shabash": ["Shabash!", "શાભાશ!"],
  }),
  kn: mkDraft({
    "question.consent": ["Ivattu vyayama madona?", "ಇವತ್ತು ವ್ಯಾಯಾಮ ಮಾಡೋಣ?"],
    "alert.stop_now": ["Nilli, kurito. Kutumbakke heluttene.", "ನಿಲ್ಲಿ, ಕುಳಿತುಕೊಳ್ಳಿ. ಕುಟುಂಬಕ್ಕೆ ಹೇಳುತ್ತೇನೆ."],
    "praise.shabash": ["Shabash!", "ಶಾಭಾಶ್!"],
  }),
  ml: mkDraft({
    "question.consent": ["Innu vyayamam cheyyamo?", "ഇന്ന് വ്യായാമം ചെയ്യാമോ?"],
    "alert.stop_now": ["Nikkuka, iriku. Kudumbathine parayam.", "നിക്കുക, ഇരിക്കുക. കുടുംബത്തെ പറയാം."],
    "praise.shabash": ["Shabash!", "ശാബാശ്!"],
  }),
  or: mkDraft({
    "question.consent": ["Aaji kasrata kariba?", "ଆଜି କସରତ କରିବା?"],
    "alert.stop_now": ["Ruhantu, basantu. Paribara ku kahibi.", "ରୁହନ୍ତୁ, ବସନ୍ତୁ। ପରିବାରକୁ କହିବି।"],
    "praise.shabash": ["Shabash!", "ଶାବାଶ!"],
  }),
  as: mkDraft({
    "question.consent": ["Aaji kasrat koribo ne?", "আজি কসৰত কৰিব নে?"],
    "alert.stop_now": ["Thakok, Bohok. Paribarok jonam.", "থাকক, বহক। পৰিয়ালক জনাম।"],
    "praise.shabash": ["Shabash!", "শাহ!" ],
  }),
  ur: mkDraft({
    "question.consent": ["Aaj ki kasrat karein?", "آج کی کسرت کریں؟"],
    "alert.stop_now": ["Ruk jaiye, baithe rahiye. Main ghar walon ko bata rahi hoon.", "رک جائیے، بیٹھے رہیے۔ میں گھر والوں کو بتا رہی ہوں۔"],
    "praise.shabash": ["Shabash!", "شاباش!"],
  }),
};

function mkDraft(overrides: Record<string, [string, string]>) {
  const base = { ...hi };
  for (const [id, [display, spoken]] of Object.entries(overrides)) {
    base[id] = { display, spoken };
  }
  for (const id of Object.keys(base)) {
    if (!base[id].spoken || base[id].spoken === hi[id]?.spoken) {
      const h = hi[id];
      if (h) base[id] = { display: h.display, spoken: h.spoken };
    }
  }
  return base;
}

const locales: Record<string, Record<string, { display: string; spoken: string }>> = {
  hi,
  "hi-Latn": hiLatn(),
  "en-IN": en,
  ...drafts,
};

for (const [locale, prompts] of Object.entries(locales)) {
  const dir = join(ROOT, locale);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "prompts.json"), `${JSON.stringify(prompts, null, 2)}\n`);
  writeFileSync(join(dir, "STATUS.json"), `${JSON.stringify(statusFor(locale), null, 2)}\n`);
}

console.log(`Wrote ${Object.keys(locales).length} locale packs under content/`);