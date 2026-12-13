#!/usr/bin/env node
/**
 * Generate Playwright fake-mic WAV fixtures via Sarvam Bulbul TTS (reviewer-run; needs SARVAM_API_KEY).
 *
 *   node scripts/make-audio-fixtures.mjs
 *
 * Writes: e2e/fixtures/audio/hi-chest-pain.wav, pa-chest-pain.wav, hi-counts.wav
 */
import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "e2e/fixtures/audio");

const FIXTURES = [
  { file: "hi-chest-pain.wav", text: "सीने में दर्द", lang: "hi-IN" },
  { file: "pa-chest-pain.wav", text: "ਛਾਤੀ ਵਿੱਚ ਦਰਦ", lang: "pa-IN" },
  { file: "hi-counts.wav", text: "एक दो तीन चार पाँच छह सात आठ नौ दस", lang: "hi-IN" },
];

function loadEnvLocal() {
  const p = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const k = t.slice(0, i).trim();
    const v = t.slice(i + 1).trim();
    if (!(k in process.env)) process.env[k] = v;
  }
}

async function bulbulWav(text, lang) {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new Error("SARVAM_API_KEY missing — add to .env.local");
  const model = process.env.SARVAM_TTS_MODEL?.trim() || "bulbul:v4-flash";
  // The fixture plays the elder, so use an older male voice per language.
  const speaker = lang === "pa-IN" ? "anand_pa_conversation" : "ratan_hi_recovery";
  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": key,
    },
    body: JSON.stringify({
      text,
      language_code: lang,
      model,
      speaker,
      speech_sample_rate: 16000,
      output_audio_codec: "wav",
    }),
  });
  if (!res.ok) throw new Error(`Sarvam TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const b64 = json.audios?.[0];
  if (!b64) throw new Error("Sarvam TTS: no audio in response");
  return Buffer.from(b64, "base64");
}

async function main() {
  loadEnvLocal();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const fx of FIXTURES) {
    const buf = await bulbulWav(fx.text, fx.lang);
    const out = path.join(OUT_DIR, fx.file);
    fs.writeFileSync(out, buf);
    console.log("wrote", out, `(${buf.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});