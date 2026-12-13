/**
 * Pre-render static prompt clips per locale into public/clips/<locale>/.
 * Sarvam Bulbul when SARVAM_API_KEY is set; Azure F0 or Edge fallback otherwise.
 * Skips files whose content hash is unchanged. Throttle ~20 req/min on live APIs.
 *
 * Run: npm run clips:render [--stub] [--locale hi] [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { LOCALES, loadPromptPack, masterPromptIds, fillPrompt, type Locale } from "@/lib/content";
import { clipContentHash, loadVoices, type VoicesFile } from "@/lib/speech/voices";
import { clipsDir, type ClipManifest } from "../services/voice-gateway/src/tts/clips";
import { synthesizeAzureClip } from "../services/voice-gateway/src/tts/azure";
import { synthesizeBulbulClip } from "../services/voice-gateway/src/tts/bulbul";
import { getSpendMeter } from "../services/voice-gateway/src/spend-guard";
import { pcm16ToMulaw } from "../services/voice-gateway/src/audio/mulaw";

const HERO: Locale[] = ["hi", "hi-Latn", "en-IN", "pa"];
const RATE_PER_MIN = 20;
const MS_BETWEEN = Math.ceil(60_000 / RATE_PER_MIN);

/** Per-locale overrides so Punjabi clips use Gurmukhi for the salutation. */
const LOCALE_PARAMS: Partial<Record<Locale, Record<string, string>>> = {
  pa: { greetDeva: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ", salDeva: "ਪਾਪਾ ਜੀ", praiseDeva: "ਸ਼ਾਬਾਸ਼", familyDeva: "ਰੋਹਿਤ ਜੀ" },
};

const RENDER_PARAMS: Record<string, string> = {
  greet: "Namaste",
  greetDeva: "नमस्ते",
  sal: "Papa ji",
  salDeva: "पापा जी",
  family: "Rohit ji",
  familyDeva: "रोहित जी",
  word: "ek",
  wordDeva: "एक",
  countLabel: "das",
  countLabelDeva: "दस",
  ordinal: "Pehli",
  ordinalDeva: "पहली",
  exName: "kursi par pair uchhalna",
  exNameDeva: "कुर्सी पर पैर उछालना",
  time: "saat baje tees minute",
  timeDeva: "सात बजे तीस मिनट",
  note: "aaj halke se",
  praise: "Shabaash",
  praiseDeva: "शाबाश",
  noteDeva: "आज हल्के से",
};

function loadEnvLocal(): void {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    /* demo */
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function stubMulaw(durationMs = 200): Buffer {
  const frames = Math.max(1, Math.floor(durationMs / 20));
  const pcm = new Int16Array(frames * 160);
  return Buffer.from(pcm16ToMulaw(pcm));
}

function stubMp3(): Buffer {
  return Buffer.from([0xff, 0xfb, 0x90, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
}

async function synthMp3Fallback(locale: Locale, text: string): Promise<Buffer> {
  const { synthesize } = await import("@/lib/server/tts");
  const lang = locale === "en-IN" ? "en" : "hi";
  return synthesize(text.slice(0, 380), lang);
}

type RenderBackend = "stub" | "bulbul" | "azure" | "edge-fallback";

function pickBackend(voices: VoicesFile, stub: boolean): RenderBackend {
  if (stub) return "stub";
  if (process.env.SARVAM_API_KEY?.trim() && voices.bulbul) return "bulbul";
  if (process.env.AZURE_SPEECH_KEY?.trim()) return "azure";
  return "edge-fallback";
}

async function renderLocale(
  locale: Locale,
  opts: { stub: boolean; dryRun: boolean },
): Promise<number> {
  const voices: VoicesFile = loadVoices(locale);
  const pack = loadPromptPack(locale);
  const ids = masterPromptIds();
  const outDir = clipsDir(locale);
  const manifestPath = path.join(outDir, "manifest.json");
  const prev: ClipManifest | null = fs.existsSync(manifestPath)
    ? (JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ClipManifest)
    : null;

  const backend = pickBackend(voices, opts.stub);
  const provider =
    backend === "bulbul"
      ? "bulbul"
      : backend === "azure"
        ? "azure"
        : backend === "stub"
          ? "stub"
          : "edge-fallback";
  const voiceId =
    backend === "bulbul"
      ? (voices.bulbul?.speaker ?? voices.azure.voice)
      : voices.azure.voice;
  const rate = voices.azure.rate;

  const entries: ClipManifest["entries"] = {};
  let rendered = 0;
  let charsUsed = 0;
  const sarvamKey = process.env.SARVAM_API_KEY;

  for (const promptId of ids) {
    const row = pack[promptId];
    if (!row) continue;
    const spoken = fillPrompt(row, { ...RENDER_PARAMS, ...(LOCALE_PARAMS[locale] ?? {}) }).spoken;
    const hash = clipContentHash({
      locale,
      provider,
      voice: voiceId,
      rate,
      text: spoken,
    });
    entries[promptId] = {
      promptId,
      spoken,
      hash,
      mp3: `${promptId}.mp3`,
      ulaw: `${promptId}.ulaw`,
    };
    const mp3Path = path.join(outDir, `${promptId}.mp3`);
    const ulawPath = path.join(outDir, `${promptId}.ulaw`);
    if (
      prev?.entries[promptId]?.hash === hash &&
      fs.existsSync(mp3Path) &&
      fs.existsSync(ulawPath)
    ) {
      continue;
    }
    if (opts.dryRun) {
      console.log(locale, promptId, spoken.slice(0, 48));
      continue;
    }
    fs.mkdirSync(outDir, { recursive: true });
    let mp3: Buffer;
    let ulaw: Buffer;
    if (backend === "stub") {
      mp3 = stubMp3();
      ulaw = stubMulaw(120 + spoken.length * 8);
    } else if (backend === "bulbul") {
      await sleep(MS_BETWEEN);
      const files = await synthesizeBulbulClip(locale, spoken, sarvamKey);
      mp3 = files.mp3;
      ulaw = files.ulaw;
      getSpendMeter().recordTtsChars(spoken.length * 2); // mp3 + μ-law = two Bulbul requests
      charsUsed += spoken.length * 2;
    } else if (backend === "azure") {
      await sleep(MS_BETWEEN);
      const files = await synthesizeAzureClip(locale, spoken);
      mp3 = files.mp3;
      ulaw = files.ulaw;
    } else {
      await sleep(120);
      mp3 = await synthMp3Fallback(locale, spoken);
      ulaw = stubMulaw(120 + spoken.length * 8);
    }
    fs.writeFileSync(mp3Path, mp3);
    fs.writeFileSync(ulawPath, ulaw);
    rendered++;
  }

  if (!opts.dryRun) {
    const manifest: ClipManifest = {
      version: 1,
      locale,
      provider,
      voice: voiceId,
      rate,
      entries,
    };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  }
  if (charsUsed > 0) {
    console.log(`${locale}: ${rendered} clips · ${charsUsed} Bulbul chars this locale`);
  }
  return rendered;
}

async function v3DryRun(): Promise<void> {
  const { PROMPTS, renderPrompt } = await import("@/v3/domain/prompts");
  let totalChars = 0;
  const missing: string[] = [];
  for (const id of Object.keys(PROMPTS)) {
    for (const lang of ["hi", "pa", "en"] as const) {
      const text = renderPrompt(id, lang);
      totalChars += text.length;
      const locale = lang === "en" ? "en-IN" : lang;
      const fp = path.join(process.cwd(), "public", "clips", locale, `${id}.mp3`);
      if (!fs.existsSync(fp)) missing.push(`${locale}/${id}.mp3`);
    }
  }
  console.log(`v3 prompts: ${Object.keys(PROMPTS).length} ids · ${totalChars} chars (dry-run, no Sarvam spend)`);
  for (const line of missing) console.log(`missing: ${line}`);
}

async function main(): Promise<void> {
  loadEnvLocal();
  if (process.argv.includes("--v3") && process.argv.includes("--dry-run")) {
    await v3DryRun();
    return;
  }
  const stub = process.argv.includes("--stub");
  const dryRun = process.argv.includes("--dry-run");
  const only = process.argv.find((a, i) => process.argv[i - 1] === "--locale") as Locale | undefined;
  const order = [...HERO, ...LOCALES.filter((l) => !HERO.includes(l))];
  const targets = only ? [only] : order;
  let total = 0;
  for (const locale of targets) {
    const n = await renderLocale(locale, { stub, dryRun });
    total += n;
    console.log(`${locale}: ${n} clips written`);
  }
  const spend = getSpendMeter().snapshot();
  console.log(
    `done, ${total} new/updated clips · spend guard: ${spend.ttsChars} TTS chars · ₹${spend.inrEstimate.toFixed(2)} est`,
  );
}

void main();