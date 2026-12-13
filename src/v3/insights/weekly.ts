import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Tri, WeeklySummary } from "@/v3/contracts";
import { dateKey } from "@/lib/dates";
import { readStore, updateStore } from "@/lib/server/store";
import { buildElderFacts } from "@/v3/insights/facts";
import { queueFamilyMessage } from "@/v3/messaging/delivery";
import { synthesizeBulbulMp3 } from "@/lib/server/bulbul-tts";
import { isLocale } from "@/lib/content/locales";

function weekStartDate(at = new Date()): string {
  const d = new Date(at);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return dateKey(d);
}

export function templateWeeklyText(elderId: string): Tri {
  const facts = buildElderFacts(elderId, 7);
  return {
    en: `Week for Papa ji: ${facts.sessionsDone} sessions, ${facts.minutesTotal} minutes. Sahara is an exercise coach, not a doctor.`,
    hi: `पापा जी का हफ़्ता: ${facts.sessionsDone} सत्र, ${facts.minutesTotal} मिनट। सहारा व्यायाम कोच है, डॉक्टर नहीं।`,
  };
}

async function geminiWeekly(elderId: string): Promise<Tri | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const facts = buildElderFacts(elderId, 7);
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(8_000),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Write a short weekly family summary in English and Hindi as JSON {"en":"...","hi":"..."} using only these facts. No medical advice. ${JSON.stringify(facts)}`,
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
        }),
      },
    );
    if (!res.ok) return null;
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Tri;
    if (parsed.en && parsed.hi) return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function generateWeeklySummary(elderId: string): Promise<WeeklySummary> {
  const gemini = await geminiWeekly(elderId);
  const text = gemini ?? templateWeeklyText(elderId);
  const mode = gemini ? "gemini" : "template";
  const id = randomUUID();
  const weekStart = weekStartDate();
  let audioPath: string | undefined;

  const allowSpend = process.env.SAHARA_ALLOW_TTS_SPEND === "1" && process.env.SARVAM_API_KEY?.trim();
  if (allowSpend) {
    try {
      const locale = isLocale("hi") ? "hi" : "en-IN";
      const mp3 = await synthesizeBulbulMp3(locale, text.hi);
      const dir = path.join(process.env.DATA_DIR?.trim() || path.join(process.cwd(), "data"), "weekly-summaries");
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, `${id}.mp3`);
      fs.writeFileSync(file, mp3);
      audioPath = file;
    } catch {
      audioPath = undefined;
    }
  }

  const summary: WeeklySummary = {
    id,
    elderId,
    weekStart,
    text,
    mode,
    audioPath,
    sentAt: new Date().toISOString(),
  };

  updateStore((data) => {
    if (!data.weeklySummaries) data.weeklySummaries = [];
    data.weeklySummaries.push(summary);
  });

  const elder = readStore().elders.find((e) => e.id === elderId);
  if (elder) {
    queueFamilyMessage({
      elderId,
      callId: `weekly-${id}`,
      to: elder.familyWhatsapp,
      toName: elder.familyName,
      waKind: "weekly_summary",
      lang: "en",
      fill: {},
    });
  }

  return summary;
}

export function getLatestWeeklySummary(elderId: string): WeeklySummary | null {
  const rows = (readStore().weeklySummaries ?? []).filter((s) => s.elderId === elderId);
  return rows.at(-1) ?? null;
}