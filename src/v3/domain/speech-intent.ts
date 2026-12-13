import type { Digit, ExpectKind } from "@/v3/contracts";

/**
 * Map a final speech transcript to the keypad digit the v3 flow expects, so a caller
 * who says "haan" / "ठीक है" / "ਦੋ" gets the same reply as one who presses 1 / 2.
 * Returns null when the words don't answer the current question.
 */
const NO_RE = /\b(nahi|nahin|nai|na|no|nope|mat)\b|नहीं|नही|ना\b|मत|ਨਹੀਂ|ਨਹੀ|ਨਾ/i;
const YES_RE =
  /\b(haan|haa|han|ha|ji|jee|theek|thik|thick|ok|okay|chalo|bilkul|sure|yes|yeah|ready|taiyar|tayyar|achha|acha)\b|हाँ|हां|हा\b|जी|ठीक|बिल्कुल|चलो|तैयार|अच्छा|ਹਾਂ|ਜੀ|ਠੀਕ|ਬਿਲਕੁਲ|ਚਲੋ|ਤਿਆਰ|ਅੱਛਾ/i;

const NUMBER_WORDS: Array<[number, RegExp]> = [
  [1, /\b(1|one|ek|pehla|pehli)\b|एक|१|ਇੱਕ|ਇਕ|੧/i],
  [2, /\b(2|two|do|doosra|dusra)\b|दो|२|ਦੋ|੨/i],
  [3, /\b(3|three|teen|tin)\b|तीन|३|ਤਿੰਨ|੩/i],
  [4, /\b(4|four|char|chaar)\b|चार|४|ਚਾਰ|੪/i],
  [5, /\b(5|five|paanch|panch)\b|पांच|पाँच|५|ਪੰਜ|੫/i],
];

function clean(text: string): string {
  return text.replace(/[।.,!?;:"'()]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

function numberIn(text: string, max: number): number | null {
  for (const [n, re] of NUMBER_WORDS) {
    if (n <= max && re.test(text)) return n;
  }
  return null;
}

export function speechToDigit(text: string, expect: ExpectKind): Digit | null {
  const t = clean(text);
  if (!t) return null;
  switch (expect) {
    case "yes_no":
    case "any": {
      if (NO_RE.test(t)) return "2";
      if (YES_RE.test(t)) return "1";
      const n = numberIn(t, 2);
      if (n) return String(n) as Digit;
      return expect === "any" ? "1" : null;
    }
    case "feel_1_3": {
      const n = numberIn(t, 3);
      if (n) return String(n) as Digit;
      if (/\b(thak|thaka|thaki|tired)\b|थक|ਥੱਕ|ਥਕ/i.test(t)) return "2";
      if (/\b(kharab|bimar|beemar|unwell|dard)\b|खराब|ख़राब|बीमार|दर्द|ਖ਼ਰਾਬ|ਖਰਾਬ|ਬਿਮਾਰ|ਦਰਦ/i.test(t)) return "3";
      if (YES_RE.test(t) && !NO_RE.test(t)) return "1";
      return null;
    }
    case "pain_1_5": {
      const n = numberIn(t, 5);
      return n ? (String(n) as Digit) : null;
    }
    default:
      return null;
  }
}
