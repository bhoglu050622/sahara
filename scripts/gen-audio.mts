/**
 * Pre-generates MP3s for every line the demo call can say, so the hosted demo plays a natural
 * female voice without waiting on the TTS service. Run: npx tsx scripts/gen-audio.mts [--list]
 * Output: public/audio/<key>.mp3 and public/audio/manifest.json (list of keys).
 */
import fs from "node:fs";
import path from "node:path";
import { createEngine, step, type EngineEvent, type EngineState, type SpokenLine } from "@/lib/conversation/engine";
import { DEMO_SCENARIOS } from "@/lib/conversation/demo-scenarios";
import { ttsKey, ttsTextFor, type TtsLang } from "@/lib/tts";
import type { Condition, Language } from "@/lib/types";

const OUT = path.join(process.cwd(), "public", "audio");
const UTTER = ["haan ji", "nahi", "thoda", "kam", "bahut", "theek hai", "koi dard nahi", "dard ho raha hai", "chakkar aa raha hai", "kal karenge", "seene mein dard", "saans phool rahi hai", "kuch samajh nahi aaya", "ruko", "yes", "no", "a little", "a lot"];
const CONDITIONS: Condition[] = ["knee_pain", "hip_fracture", "back_pain", "hand_fracture", "general_strength", "general_mobility"];

let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];

const want = new Map<string, { lang: TtsLang; text: string }>();
const add = (lines: SpokenLine[], lang: TtsLang) => {
  for (const l of lines) {
    const text = ttsTextFor(l, lang);
    if (text) want.set(ttsKey(lang, text), { lang, text });
  }
};

function randomEvent(): EngineEvent {
  const r = rand();
  if (r < 0.12) return { type: "keypad", key: pick(["1", "2", "3"]) };
  if (r < 0.2) return { type: "silence" };
  return { type: "utterance", text: pick(UTTER), confidence: 0.9 };
}

for (const [lang, language] of [["hi", "hinglish"], ["en", "english"]] as [TtsLang, Language][]) {
  for (const condition of CONDITIONS) {
    for (const quick of [true, false]) {
      const cfg = { salutation: "Taya ji", condition, language, callTime: "07:30", quick };
      const walks = condition === "knee_pain" ? 300 : 60;
      for (let w = 0; w < walks; w++) {
        let res: { state: EngineState; lines: SpokenLine[] } = step(createEngine(cfg), { type: "start" });
        add(res.lines, lang);
        for (let i = 0; i < 60 && !res.state.ended; i++) {
          res = step(res.state, randomEvent());
          add(res.lines, lang);
        }
      }
      for (const sc of DEMO_SCENARIOS) {
        let res = step(createEngine(cfg), { type: "start" });
        add(res.lines, lang);
        for (const t of sc.turns) {
          if (res.state.ended) break;
          res = step(res.state, t.event as EngineEvent);
          add(res.lines, lang);
        }
      }
    }
  }
}

const list = [...want.entries()];
if (process.argv.includes("--list")) {
  for (const [k, v] of list) console.log(k, v.text);
  console.log(list.length, "lines");
  process.exit(0);
}

const { synthesize } = await import("@/lib/server/tts");
fs.mkdirSync(OUT, { recursive: true });
let made = 0;
let failed = 0;
const queue = list.filter(([k]) => !fs.existsSync(path.join(OUT, `${k}.mp3`)));
async function worker() {
  for (let item = queue.shift(); item; item = queue.shift()) {
    const [key, { lang, text }] = item;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        fs.writeFileSync(path.join(OUT, `${key}.mp3`), await synthesize(text, lang));
        made++;
        break;
      } catch (e) {
        if (attempt === 2) {
          failed++;
          console.warn("failed", key, text, (e as Error).message);
        }
      }
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
const keys = list.map(([k]) => k).filter((k) => fs.existsSync(path.join(OUT, `${k}.mp3`))).sort();
// Drop clips no longer used by the script.
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".mp3") && !keys.includes(f.slice(0, -4))) fs.unlinkSync(path.join(OUT, f));
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(keys));
console.log(`lines ${list.length}, new ${made}, failed ${failed}, total clips ${keys.length}`);
