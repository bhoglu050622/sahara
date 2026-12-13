/**
 * Fills spoken fields for draft locale packs via Gemini (needs GEMINI_API_KEY in .env.local).
 * Run: npx tsx scripts/translate-packs-gemini.mts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), "content");

async function loadEnvLocal(): Promise<void> {
  try {
    const raw = readFileSync(join(process.cwd(), ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i <= 0) continue;
      const k = t.slice(0, i).trim();
      const v = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  } catch {
    /* demo mode */
  }
}

/** Edit before running: locales to refresh from `hi` via Gemini. */
const TARGETS = ["pa", "bn", "mr", "te", "ta", "gu", "kn", "ml", "or", "as", "ur"] as const;

const SCRIPT_RULES: Record<string, string> = {
  pa: "Gurmukhi script only in spoken. Roman transliteration in display. Elder honorifics. Max twelve words per spoken line. Numbers as words, not digits.",
  bn: "Bengali script only in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line. Numbers as words.",
  mr: "Devanagari Marathi in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  te: "Telugu script in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  ta: "Tamil script in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  gu: "Gujarati script in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  kn: "Kannada script in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  ml: "Malayalam script in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  or: "Odia script in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  as: "Assamese Bengali script in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
  ur: "Perso-Arabic Urdu in spoken. Roman in display. Elder honorifics. Max twelve words per spoken line.",
};

async function geminiTranslate(locale: string, hiPack: Record<string, { display: string; spoken: string }>) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!key) {
    console.warn("GEMINI_API_KEY missing — skip", locale);
    return null;
  }
  const rule = SCRIPT_RULES[locale];
  const prompt = `You localize Sahara, a phone exercise coach for Indian elders.
Locale: ${locale}. ${rule}
Keep every {placeholder} token exactly unchanged — same count and names as input, never add {sal} or others.
Return ONLY valid JSON: same keys as input, each value { "display": "...", "spoken": "..." }.
Input JSON:
${JSON.stringify(hiPack)}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
    }),
  });
  if (!res.ok) {
    console.error(locale, await res.text());
    return null;
  }
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  return JSON.parse(text) as Record<string, { display: string; spoken: string }>;
}

await loadEnvLocal();
const hi = JSON.parse(readFileSync(join(ROOT, "hi", "prompts.json"), "utf8"));

for (const locale of TARGETS) {
  console.log("Translating", locale);
  const translated = await geminiTranslate(locale, hi);
  if (!translated) continue;
  writeFileSync(join(ROOT, locale, "prompts.json"), `${JSON.stringify(translated, null, 2)}\n`);
}

console.log("Done.");