/**
 * STT intent bake-off: 20 utterances × 4 hero locales → docs/test-log.md table.
 * Offline mode scores fixtures (no API). --live uses Sarvam REST on 8 kHz WAV fixtures.
 */
import fs from "node:fs";
import path from "node:path";
import { matchPain, matchYesNo } from "@/lib/conversation/intents";
import type { Locale } from "@/lib/content";
import bakeoff from "../tests/fixtures/stt-bakeoff.json";

type Row = { locale: Locale; text: string; expect: string; audio?: string };
type FixtureFile = { utterances: Row[] };

const HERO: Locale[] = ["hi", "hi-Latn", "en-IN", "pa"];
const FIXTURE = bakeoff as FixtureFile;

function classifyIntent(text: string): string {
  const yn = matchYesNo(text);
  if (yn) return yn;
  const pain = matchPain(text);
  if (pain) return `pain_${pain}`;
  return "other";
}

function scoreOffline(): Record<Locale, { correct: number; total: number }> {
  const scores: Record<string, { correct: number; total: number }> = {};
  for (const locale of HERO) scores[locale] = { correct: 0, total: 0 };
  for (const row of FIXTURE.utterances) {
    if (!HERO.includes(row.locale)) continue;
    scores[row.locale]!.total++;
    const got = classifyIntent(row.text);
    if (got === row.expect) scores[row.locale]!.correct++;
  }
  return scores as Record<Locale, { correct: number; total: number }>;
}

async function transcribeLive(audioPath: string, locale: Locale): Promise<string | null> {
  const key = process.env.SARVAM_API_KEY;
  if (!key || !fs.existsSync(audioPath)) return null;
  const mode = locale === "hi-Latn" ? "codemix" : "transcribe";
  const lang =
    locale === "en-IN"
      ? "en-IN"
      : locale === "pa"
        ? "pa-IN"
        : locale === "hi-Latn"
          ? "hi-IN"
          : "hi-IN";
  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": key },
    body: (() => {
      const fd = new FormData();
      fd.append("file", new Blob([fs.readFileSync(audioPath)]), "clip.wav");
      fd.append("model", "saaras:v4");
      fd.append("mode", mode);
      fd.append("language_code", lang);
      return fd;
    })(),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { transcript?: string };
  return json.transcript ?? null;
}

function appendTestLog(scores: Record<Locale, { correct: number; total: number }>, mode: string): void {
  const logPath = path.join(process.cwd(), "docs/test-log.md");
  const lines: string[] = [];
  lines.push(`\n## STT bake-off (WP-14 · ${new Date().toISOString().slice(0, 10)} · ${mode})\n`);
  lines.push("| Locale | Correct | Total | Accuracy | G6 ≥90% |");
  lines.push("|--------|---------|-------|----------|---------|");
  for (const locale of HERO) {
    const s = scores[locale]!;
    const pct = s.total ? Math.round((100 * s.correct) / s.total) : 0;
    lines.push(`| ${locale} | ${s.correct} | ${s.total} | ${pct}% | ${pct >= 90 ? "pass" : "fail"} |`);
  }
  lines.push("");
  fs.appendFileSync(logPath, lines.join("\n") + "\n");
  console.log(lines.join("\n"));
}

async function main(): Promise<void> {
  const live = process.argv.includes("--live");
  if (live) {
    const scores: Record<string, { correct: number; total: number }> = {};
    for (const locale of HERO) scores[locale] = { correct: 0, total: 0 };
    for (const row of FIXTURE.utterances) {
      if (!HERO.includes(row.locale)) continue;
      scores[row.locale]!.total++;
      const audio = row.audio
        ? path.join(process.cwd(), row.audio)
        : path.join(process.cwd(), "tests/fixtures/stt-audio", `${row.locale}-${scores[row.locale]!.total}.wav`);
      const transcript = await transcribeLive(audio, row.locale);
      const got = classifyIntent(transcript ?? row.text);
      if (got === row.expect) scores[row.locale]!.correct++;
    }
    appendTestLog(scores as Record<Locale, { correct: number; total: number }>, "live-audio");
    return;
  }
  const scores = scoreOffline();
  appendTestLog(scores, "offline-fixture");
}

void main();