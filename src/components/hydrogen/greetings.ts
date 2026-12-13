export type Greeting = {
  id: string;
  script: string;
  roman: string;
  devanagari: string;
  font: string;
};

/** Fourteen morning greetings Sahara can speak. */
export const GREETINGS: Greeting[] = [
  { id: "hi", script: "नमस्ते", roman: "Namaste Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्ते पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-devanagari)" },
  { id: "pa", script: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", roman: "Sat Sri Akal Papa ji, main Sahara bol rahi hoon.", devanagari: "सत श्री अकाल पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-gurmukhi)" },
  { id: "bn", script: "নমস্কার", roman: "Nomoshkar Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्कार पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-bengali)" },
  { id: "ta", script: "வணக்கம்", roman: "Vanakkam Papa ji, main Sahara bol rahi hoon.", devanagari: "वनक्कम पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-tamil)" },
  { id: "te", script: "నమస్కారం", roman: "Namaskaram Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्कारम पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-telugu)" },
  { id: "kn", script: "ನಮಸ್ಕಾರ", roman: "Namaskara Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्कार पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-kannada)" },
  { id: "ml", script: "നമസ്കാരം", roman: "Namaskaram Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्कारम पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-malayalam)" },
  { id: "gu", script: "નમસ્તે", roman: "Namaste Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्ते पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-gujarati)" },
  { id: "or", script: "ନମସ୍କାର", roman: "Namaskar Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्कार पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-oriya)" },
  { id: "as", script: "আদাব", roman: "Aadaab Papa ji, main Sahara bol rahi hoon.", devanagari: "आदाब पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-bengali)" },
  { id: "ur", script: "السلام علیکم", roman: "Assalam alaikum Papa ji, main Sahara bol rahi hoon.", devanagari: "सलाम पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-urdu)" },
  { id: "bho", script: "प्रणाम", roman: "Pranam Papa ji, main Sahara bol rahi hoon.", devanagari: "प्रणाम पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-devanagari)" },
  { id: "mr", script: "नमस्कार", roman: "Namaskar Papa ji, main Sahara bol rahi hoon.", devanagari: "नमस्कार पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-devanagari)" },
  { id: "en", script: "Hello", roman: "Hello Papa ji, main Sahara bol rahi hoon.", devanagari: "हेलो पापा जी, मैं सहारा बोल रही हूँ।", font: "var(--font-sans)" },
];

export const CALL_LANGUAGES = GREETINGS.map((g) => ({ id: g.id, label: g.script }));
