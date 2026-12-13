const ALLOWED_TERMS = ["Sahara", "WhatsApp", "Chrome", "https", "112"] as const;

const LATIN_TOKEN = /^[A-Za-z][A-Za-z0-9'’.-]*$/;

const ENGLISH_CALENDAR =
  /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|am|pm)\b/gi;

function stripAllowedTerms(text: string): string {
  let out = text;
  for (const term of ALLOWED_TERMS) {
    const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    out = out.replace(re, " ");
  }
  return out;
}

/** English weekday/month tokens and am/pm that leak on Hindi/Punjabi UI. */
export function findEnglishCalendarLeaks(text: string): string[] {
  const cleaned = stripAllowedTerms(text);
  const found = new Set<string>();
  const re = new RegExp(ENGLISH_CALENDAR.source, ENGLISH_CALENDAR.flags);
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    found.add(m[0]);
  }
  return [...found];
}

/** Visible runs of `minWords` or more consecutive Latin tokens (after allow-list stripping). */
export function findLatinWordRuns(text: string, minWords = 3): string[] {
  const cleaned = stripAllowedTerms(text);
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const violations: string[] = [];
  let run: string[] = [];

  const flush = () => {
    if (run.length >= minWords) violations.push(run.join(" "));
    run = [];
  };

  for (const token of tokens) {
    if (LATIN_TOKEN.test(token)) {
      run.push(token);
    } else {
      flush();
    }
  }
  flush();
  return violations;
}