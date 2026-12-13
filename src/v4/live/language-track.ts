/**
 * Per-turn language detection + mid-conversation switch tracking. Pure and client-safe:
 * shared by useLiveCoach, /api/v4/coach/turn and the phone gateway.
 */
import { detectLocale } from "./lang";
import { languageMeta, toSarvamCode, ttsToSarvam, type LanguageChoice, type SarvamLangCode } from "./languages";

/** Romanized cue words (words that collide with common Hindi, e.g. achha/apni/chala/hu, are left out) for languages typed/transcribed in Latin script (Tanglish, Tenglish, Kanglish…). */
const ROMAN_CUES: [RegExp, SarvamLangCode][] = [
  [/\b(vanakkam|romba|nandri|enna|illai|irukku|panren|pannunga|seri|podhum|valikkudhu|appa)\b/i, "ta-IN"],
  [/\b(namaskaram|baagunnara|bagunnara|chaala|ledu|andi|cheyyandi|noppi|chaalu|nanna|nannagaru|meeru)\b/i, "te-IN"],
  [/\b(namaskara|chennagide|tumba|beku|beda|saaku|novu|maadi|neevu|appaji|illa\s+ri)\b/i, "kn-IN"],
  [/\b(namaskaram\s+achha|sukhamano|nallathu|vedana|mathi|cheyyu|ningal|enthu|entha)\b/i, "ml-IN"],
  [/\b(kasa\s+aahat|aahe|thamba|dukhtay|karaa|baba|mala|tumhi|aamhi)\b/i, "mr-IN"],
  [/\b(kemon|achhen|achen|bhalo|byatha|thamo|korun|ami)\b/i, "bn-IN"],
  [/\b(kem\s+cho|majama|saru|chhe|che|nathi|dukhe|bapuji|tame)\b/i, "gu-IN"],
  [/\b(sat\s+sri\s+akal|ki\s+haal|tusi|tuhanu|kiddan|changa|peed)\b/i, "pa-IN"],
  [/\b(namaskar\s+bapa|kemiti|achhanti|kashta|bapa)\b/i, "od-IN"],
];

const LATIN_WORD = /[A-Za-z]+/g;

/**
 * Language of ONE Papa ji turn as a Sarvam code. Native script decides first; romanized code-mix uses cue words
 * (Hinglish via detectLocale); ≥3 plain Latin words = English. Short ambiguous turns ("ok", "hmm") keep `previous`.
 */
export function detectTurnLanguage(text: string, previous?: SarvamLangCode | null): SarvamLangCode | null {
  const t = text.trim();
  if (!t) return previous ?? null;
  if (/[^\x00-\x7F]/.test(t) && /[ऀ-ൿ؀-ۿ]/.test(t)) {
    // Devanagari tie-break (Marathi vs Hindi) uses the previous language as the hint.
    return ttsToSarvam(detectLocale(t, previous === "mr-IN" ? "mr" : null));
  }
  for (const [re, code] of ROMAN_CUES) if (re.test(t)) return code;
  if (detectLocale(t, null) === "hi") return "hi-IN";
  const words = t.match(LATIN_WORD)?.length ?? 0;
  if (words >= 3) return "en-IN";
  return previous ?? (words ? "en-IN" : null);
}

export type LanguageTrack = { current: SarvamLangCode | null; previous: SarvamLangCode | null; switches: number };
export const INITIAL_LANGUAGE_TRACK: LanguageTrack = { current: null, previous: null, switches: 0 };

/** Fold one detected turn language into the track; a change from a known language counts as a mid-call switch. */
export function nextLanguageTrack(track: LanguageTrack, detected: SarvamLangCode | null): LanguageTrack {
  if (!detected || detected === track.current) return track;
  return {
    current: detected,
    previous: track.current,
    switches: track.current ? track.switches + 1 : track.switches,
  };
}

/** Bracketed app event telling Gemini Live to switch language now (pill tap), or to follow Papa ji again. */
export function languageChoiceEvent(choice: LanguageChoice, resting = false): string {
  const meta = choice === "auto" ? null : languageMeta(choice);
  if (!meta) {
    return "[language] Auto: follow Papa ji again — detect his language on every turn and reply in exactly that language or code-mix.";
  }
  const name = meta.english + " (" + meta.native + ", " + meta.code + ")";
  return (
    "[language] Papa ji chose " + name + ". Switch to " + meta.english + " right now and keep replying in " + meta.english +
    " (native script) until he picks another language or Auto." +
    (resting ? " He is resting: stay silent until [RESUME]." : " Confirm with one short warm line in " + meta.english + ".")
  );
}

/** Canned reply per language when Gemini is unavailable (spoken by Bulbul in the same language). */
export const FALLBACK_REPLIES: Record<SarvamLangCode, string> = {
  "en-IN": "Well done Papa ji, raise your arms slowly and breathe out.",
  "hi-IN": "शाबाश पापा जी, धीरे से हाथ ऊपर ले जाइए और साँस छोड़िए।",
  "ta-IN": "சபாஷ் அப்பா, மெதுவாக கைகளை மேலே தூக்கி மூச்சை விடுங்கள்.",
  "te-IN": "శభాష్ నాన్నగారు, నెమ్మదిగా చేతులు పైకి ఎత్తి శ్వాస వదలండి.",
  "kn-IN": "ಶಭಾಷ್ ಅಪ್ಪಾಜಿ, ನಿಧಾನವಾಗಿ ಕೈಗಳನ್ನು ಮೇಲೆ ಎತ್ತಿ ಉಸಿರು ಬಿಡಿ.",
  "ml-IN": "മിടുക്കൻ അച്ഛാ, പതുക്കെ കൈകൾ ഉയർത്തി ശ്വാസം വിടൂ.",
  "mr-IN": "शाब्बास बाबा, हळूहळू हात वर करा आणि श्वास सोडा.",
  "bn-IN": "শাবাশ বাবা, আস্তে আস্তে হাত উপরে তুলুন আর শ্বাস ছাড়ুন।",
  "gu-IN": "શાબાશ બાપુજી, ધીમે ધીમે હાથ ઉપર કરો અને શ્વાસ છોડો.",
  "pa-IN": "ਸ਼ਾਬਾਸ਼ ਪਾਪਾ ਜੀ, ਹੌਲੀ ਹੌਲੀ ਬਾਹਾਂ ਉੱਪਰ ਚੁੱਕੋ ਤੇ ਸਾਹ ਛੱਡੋ।",
  "od-IN": "ସାବାସ୍ ବାପା, ଧୀରେ ଧୀରେ ହାତ ଉପରକୁ ଉଠାନ୍ତୁ ଓ ନିଶ୍ୱାସ ଛାଡ଼ନ୍ତୁ।",
};

/** Reply language for a turn: an explicit pill choice wins; otherwise the utterance's own language beats a stale hint. */
export function resolveReplyLanguage(opts: {
  choice?: string | null;
  utterance?: string | null;
  hint?: string | null;
}): { reply: SarvamLangCode; detected: SarvamLangCode | null; explicit: boolean } {
  const previous = toSarvamCode(opts.hint);
  const detected = opts.utterance ? detectTurnLanguage(opts.utterance, previous) : null;
  const chosen = opts.choice && opts.choice !== "auto" ? toSarvamCode(opts.choice) : null;
  return { reply: chosen ?? detected ?? previous ?? "hi-IN", detected, explicit: !!chosen };
}
