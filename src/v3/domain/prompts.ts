import type { CallLang, PromptId, Tri } from "@/v3/contracts";

/** Wording aligned with `public/calls/calls.js` (L.*) for demo parity. */
export const PROMPTS: Record<PromptId, Tri> = {
  "v3.greet": {
    hi: "नमस्ते पापा जी! मैं सहारा हूँ। सुबह की कसरत का समय।",
    pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ! ਮੈਂ ਸਹਾਰਾ ਹਾਂ। ਸਵੇਰ ਦੀ ਕਸਰਤ ਦਾ ਵੇਲਾ।",
    en: "Namaste Papa ji! I'm Sahara. Time for your morning movement.",
  },
  "v3.ready": {
    hi: "तैयार हैं तो 1 दबाइए",
    pa: "ਤਿਆਰ ਹੋ ਤਾਂ 1 ਦਬਾਓ",
    en: "Press 1 when you're ready.",
  },
  "v3.consent": {
    hi: "यह आपकी पहली कॉल है। धीरे-धीरे, आराम से। 1 से हाँ, 2 से नहीं।",
    pa: "ਇਹ ਤੁਹਾਡੀ ਪਹਿਲੀ ਕਾਲ ਹੈ। ਹੌਲੀ ਹੌਲੀ, ਆਰਾਮ ਨਾਲ। 1 ਹਾਂ, 2 ਨਹੀਂ।",
    en: "This is your first call. Slowly, gently. Press 1 for yes, 2 for no.",
  },
  "v3.sit": {
    hi: "कुर्सी पर आराम से बैठिए। रुकना हो तो कभी भी 9 दबाइए।",
    pa: "ਕੁਰਸੀ 'ਤੇ ਆਰਾਮ ਨਾਲ ਬੈਠੋ। ਰੁਕਣਾ ਹੋਵੇ ਤਾਂ ਕਦੇ ਵੀ 9 ਦਬਾਓ।",
    en: "Sit comfortably on a chair. Press 9 any time to stop.",
  },
  "v3.feel": {
    hi: "आज कैसा लग रहा है? 1 ठीक हूँ, 2 थका हुआ, 3 तबियत ठीक नहीं",
    pa: "ਅੱਜ ਕਿਵੇਂ ਲੱਗ ਰਿਹਾ ਹੈ? 1 ਠੀਕ, 2 ਥੱਕਿਆ, 3 ਤਬੀਅਤ ਠੀਕ ਨਹੀਂ",
    en: "How do you feel today? 1 fine, 2 tired, 3 unwell.",
  },
  "v3.rest": {
    hi: "कोई बात नहीं, आज आराम कीजिए। कल मिलते हैं।",
    pa: "ਕੋਈ ਗੱਲ ਨਹੀਂ, ਅੱਜ ਆਰਾਮ ਕਰੋ। ਕੱਲ੍ਹ ਮਿਲਦੇ ਹਾਂ।",
    en: "No problem, rest today. See you tomorrow.",
  },
  "v3.exercise.arms": {
    hi: "धीरे से हाथ ऊपर उठाइए",
    pa: "ਹੌਲੀ ਹੌਲੀ ਬਾਹਾਂ ਉੱਪਰ ਚੁੱਕੋ",
    en: "Slowly raise your arms.",
  },
  "v3.exercise.shoulders": {
    hi: "कंधे धीरे-धीरे गोल घुमाइए",
    pa: "ਮੋਢੇ ਹੌਲੀ ਹੌਲੀ ਗੋਲ ਘੁਮਾਓ",
    en: "Roll your shoulders slowly.",
  },
  "v3.exercise.ankles": {
    hi: "अब टखने गोल घुमाइए",
    pa: "ਹੁਣ ਗਿੱਟੇ ਗੋਲ ਘੁਮਾਓ",
    en: "Now rotate your ankles.",
  },
  "v3.exercise.quad": {
    hi: "घुटना नीचे दबाइए… 5 सेकंड रोकिए।",
    pa: "ਗੋਡਾ ਹੇਠਾਂ ਦਬਾਓ… 5 ਸਕਿੰਟ ਰੋਕੋ।",
    en: "Press your knee down… hold for 5 seconds.",
  },
  "v3.exercise.heel": {
    hi: "एड़ी धीरे-धीरे पीछे खिसकाइए।",
    pa: "ਅੱਡੀ ਹੌਲੀ ਹੌਲੀ ਪਿੱਛੇ ਖਿਸਕਾਓ।",
    en: "Slide your heel back, slowly.",
  },
  "v3.exercise.generic": {
    hi: "अब अगला अभ्यास। धीरे धीरे करिए।",
    pa: "ਹੁਣ ਅਗਲੀ ਕਸਰਤ। ਹੌਲੀ ਹੌਲੀ ਕਰੋ।",
    en: "Next exercise. Take it slowly.",
  },
  "v3.relax": {
    hi: "और ढीला छोड़िए।",
    pa: "ਤੇ ਢਿੱਲਾ ਛੱਡੋ।",
    en: "And relax.",
  },
  "v3.good": {
    hi: "बहुत बढ़िया! ठीक लगा तो 1 दबाइए",
    pa: "ਬਹੁਤ ਵਧੀਆ! ਠੀਕ ਲੱਗਾ ਤਾਂ 1 ਦਬਾਓ",
    en: "Very good! Press 1 if that felt fine.",
  },
  "v3.skip": {
    hi: "कोई बात नहीं, इसे छोड़ देते हैं।",
    pa: "ਕੋਈ ਗੱਲ ਨਹੀਂ, ਇਸਨੂੰ ਛੱਡ ਦਿੰਦੇ ਹਾਂ।",
    en: "No problem, let's skip this one.",
  },
  "v3.repeat": {
    hi: "फिर से सुनिए।",
    pa: "ਦੁਬਾਰਾ ਸੁਣੋ।",
    en: "Let me repeat that.",
  },
  "v3.stop": {
    hi: "ठीक है, हम रुक गए। आराम कीजिए।",
    pa: "ਠੀਕ ਹੈ, ਅਸੀਂ ਰੁਕ ਗਏ। ਆਰਾਮ ਕਰੋ।",
    en: "Okay, we've stopped. Please rest.",
  },
  "v3.in30": {
    hi: "30 सेकंड में आपका हाल पूछेंगे।",
    pa: "30 ਸਕਿੰਟ ਵਿੱਚ ਤੁਹਾਡਾ ਹਾਲ ਪੁੱਛਾਂਗੇ।",
    en: "We'll check on you in 30 seconds.",
  },
  "v3.calm.check": {
    hi: "सब ठीक है? 1 दबाइए हाँ, 2 नहीं",
    pa: "ਸਭ ਠੀਕ ਹੈ? ਹਾਂ ਲਈ 1, ਨਹੀਂ ਲਈ 2 ਦਬਾਓ",
    en: "Is everything alright? Press 1 for yes, 2 for no.",
  },
  "v3.calm.thanks": {
    hi: "धन्यवाद पापा जी। परिवार को बता दिया कि सब ठीक है।",
    pa: "ਧੰਨਵਾਦ ਪਾਪਾ ਜੀ। ਪਰਿਵਾਰ ਨੂੰ ਦੱਸ ਦਿੱਤਾ ਕਿ ਸਭ ਠੀਕ ਹੈ।",
    en: "Thank you Papa ji. We've told the family you're fine.",
  },
  "v3.calm.callingSon": {
    hi: "घबराइए नहीं। हम आपके बेटे को अभी कॉल कर रहे हैं।",
    pa: "ਘਬਰਾਓ ਨਾ। ਅਸੀਂ ਤੁਹਾਡੇ ਪੁੱਤਰ ਨੂੰ ਹੁਣੇ ਕਾਲ ਕਰ ਰਹੇ ਹਾਂ।",
    en: "Don't worry. We're calling your son right now.",
  },
  "v3.redflag": {
    hi: "रुकिए, आराम कीजिए। हमने आपके बेटे को बता दिया है।",
    pa: "ਰੁਕੋ, ਆਰਾਮ ਕਰੋ। ਅਸੀਂ ਤੁਹਾਡੇ ਪੁੱਤਰ ਨੂੰ ਦੱਸ ਦਿੱਤਾ ਹੈ।",
    en: "Please stop and rest. We've told your son.",
  },
  "v3.redflag.108": {
    hi: "अगर बहुत दर्द है तो 108 पर कॉल करें।",
    pa: "ਜੇ ਬਹੁਤ ਦਰਦ ਹੈ ਤਾਂ 108 'ਤੇ ਕਾਲ ਕਰੋ।",
    en: "If the pain is severe, call 108 now.",
  },
  "v3.plan.intro": {
    hi: "आज डॉ. मेहता का घुटने का प्लान, {week} हफ़्ता।",
    pa: "ਅੱਜ ਡਾ. ਮਹਿਤਾ ਦਾ ਗੋਡੇ ਦਾ ਪਲਾਨ, {week} ਹਫ਼ਤਾ।",
    en: "Today: Dr Mehta's knee plan, week {week}.",
  },
  "v3.pain.ask": {
    hi: "आज दर्द कितना है? 1 से 5 दबाइए।",
    pa: "ਅੱਜ ਦਰਦ ਕਿੰਨਾ ਹੈ? 1 ਤੋਂ 5 ਦਬਾਓ।",
    en: "How much pain today? Press 1 to 5.",
  },
  "v3.pain.slow": {
    hi: "थोड़ा दर्द है, तो आज धीरे करेंगे। सीढ़ी वाला अभ्यास छोड़ देते हैं।",
    pa: "ਥੋੜ੍ਹਾ ਦਰਦ ਹੈ, ਤਾਂ ਅੱਜ ਹੌਲੀ ਕਰਾਂਗੇ। ਪੌੜੀ ਵਾਲੀ ਕਸਰਤ ਛੱਡ ਦਿੰਦੇ ਹਾਂ।",
    en: "A bit of pain, so we'll go slower today and skip the step-ups.",
  },
  "v3.pain.ok": {
    hi: "बढ़िया, आज पूरा प्लान करेंगे।",
    pa: "ਵਧੀਆ, ਅੱਜ ਪੂਰਾ ਪਲਾਨ ਕਰਾਂਗੇ।",
    en: "Good, we'll do the full plan today.",
  },
  "v3.pain.cancel": {
    hi: "बहुत दर्द है, आज अभ्यास नहीं। आराम कीजिए, हम डॉक्टर को बता रहे हैं।",
    pa: "ਬਹੁਤ ਦਰਦ ਹੈ, ਅੱਜ ਕਸਰਤ ਨਹੀਂ। ਆਰਾਮ ਕਰੋ, ਅਸੀਂ ਡਾਕਟਰ ਨੂੰ ਦੱਸ ਰਹੇ ਹਾਂ।",
    en: "That's a lot of pain. No exercise today. Rest, we're telling your physio.",
  },
  "v3.physio.done": {
    hi: "आज का फ़िज़ियो प्लान पूरा। रिपोर्ट डॉक्टर को भेज दी।",
    pa: "ਅੱਜ ਦਾ ਫ਼ਿਜ਼ੀਓ ਪਲਾਨ ਪੂਰਾ। ਰਿਪੋਰਟ ਡਾਕਟਰ ਨੂੰ ਭੇਜ ਦਿੱਤੀ।",
    en: "Today's physio plan is done. Report sent to your physio.",
  },
  "v3.medicine.ask": {
    hi: "क्या आपने {medicine} ली? 1 हाँ, 2 नहीं",
    pa: "ਕੀ ਤੁਸੀਂ {medicine} ਲਈ? 1 ਹਾਂ, 2 ਨਹੀਂ",
    en: "Did you take your {medicine}? Press 1 for yes, 2 for no.",
  },
  "v3.voicenote.intro": {
    hi: "{name} ने आपके लिए संदेश भेजा है।",
    pa: "{name} ਨੇ ਤੁਹਾਡੇ ਲਈ ਸੁਨੇਹਾ ਭੇਜਿਆ ਹੈ।",
    en: "{name} sent you a message.",
  },
  "v3.context.bad_air": {
    hi: "आज हवा ख़राब है। अभ्यास घर में, कुर्सी पर करेंगे।",
    pa: "ਅੱਜ ਹਵਾ ਖ਼ਰਾਬ ਹੈ। ਕਸਰਤ ਘਰ ਵਿੱਚ, ਕੁਰਸੀ 'ਤੇ ਕਰਾਂਗੇ।",
    en: "Air quality is poor today. We'll stay indoors, seated.",
  },
  "v3.context.heat": {
    hi: "आज बहुत गर्मी है। धीरे-धीरे करेंगे और पानी पिएंगे।",
    pa: "ਅੱਜ ਬਹੁਤ ਗਰਮੀ ਹੈ। ਹੌਲੀ ਹੌਲੀ ਕਰਾਂਗੇ ਅਤੇ ਪਾਣੀ ਪੀਓ।",
    en: "It's very hot today. We'll go gently and remember water.",
  },
  "v3.context.fast": {
    hi: "आज उपवास है। हल्का अभ्यास, बिना ज़ोर के।",
    pa: "ਅੱਜ ਉਪਵਾਸ ਹੈ। ਹਲਕੀ ਕਸਰਤ, ਬਿਨਾ ਜ਼ੋਰ ਦੇ।",
    en: "You're fasting today. Gentle moves only, no strain.",
  },
  "v3.context.festival": {
    hi: "आपको त्योहार की बहुत-बहुत बधाई।",
    pa: "ਤੁਹਾਨੂੰ ਤਿਉਹਾਰ ਦੀ ਲੱਖ-ਲੱਖ ਵਧਾਈ।",
    en: "Warm festival wishes to you.",
  },
  "v3.memory.say_digits": {
    hi: "तीन अंक याद रखिए: {digits}।",
    pa: "ਤਿੰਨ ਅੰਕ ਯਾਦ ਰੱਖੋ: {digits}।",
    en: "Remember these three digits: {digits}.",
  },
  "v3.memory.recall": {
    hi: "अब वही तीन अंक दबाइए।",
    pa: "ਹੁਣ ਉਹੀ ਤਿੰਨ ਅੰਕ ਦਬਾਓ।",
    en: "Now enter those three digits.",
  },
  "v3.memory.orientation": {
    hi: "क्या आज रविवार है? 1 हाँ, 2 नहीं",
    pa: "ਕੀ ਅੱਜ ਐਤਵਾਰ ਹੈ? 1 ਹਾਂ, 2 ਨਹੀਂ",
    en: "Is today Sunday? Press 1 for yes, 2 for no.",
  },
  "v3.done": {
    hi: "आज का अभ्यास पूरा! शाबाश पापा जी!",
    pa: "ਅੱਜ ਦੀ ਕਸਰਤ ਪੂਰੀ! ਸ਼ਾਬਾਸ਼ ਪਾਪਾ ਜੀ!",
    en: "Today's practice is complete. Well done, Papa ji!",
  },
  "v3.tomorrow": {
    hi: "कल सुबह 7:30 बजे फिर मिलेंगे।",
    pa: "ਕੱਲ੍ਹ ਸਵੇਰੇ 7:30 ਵਜੇ ਫਿਰ ਮਿਲਾਂਗੇ।",
    en: "See you again tomorrow at 7:30 AM.",
  },
  "v3.family.connect": {
    hi: "आपके बेटे से जोड़ रहे हैं…",
    pa: "ਤੁਹਾਡੇ ਪੁੱਤਰ ਨਾਲ ਜੋੜ ਰਹੇ ਹਾਂ…",
    en: "Connecting you to your son…",
  },
};

const EXERCISE_PROMPT: Record<string, PromptId> = {
  arm_raise: "v3.exercise.arms",
  shoulder_rolls: "v3.exercise.shoulders",
  ankle_circles: "v3.exercise.ankles",
  quad_set: "v3.exercise.quad",
  heel_slide: "v3.exercise.heel",
};

export function exercisePromptId(exerciseId: string): PromptId {
  return EXERCISE_PROMPT[exerciseId] ?? "v3.exercise.generic";
}

export function promptIdsUsed(): PromptId[] {
  return Object.keys(PROMPTS).sort();
}

function pickLang(tri: Tri, lang: CallLang): string {
  if (lang === "pa" && tri.pa) return tri.pa;
  if (lang === "hi") return tri.hi;
  return tri.en;
}

export function renderPrompt(
  id: PromptId,
  lang: CallLang,
  params?: Record<string, string | number>,
): string {
  const tri = PROMPTS[id] ?? { en: id, hi: id };
  let text = pickLang(tri, lang);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      text = text.split(`{${key}}`).join(String(value));
    }
  }
  return text;
}