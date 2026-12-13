import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/lib/content/locales";
import { clipContentHash, loadVoices, type VoicesFile } from "@/lib/speech/voices";

export type ClipManifestEntry = {
  promptId: string;
  spoken: string;
  hash: string;
  mp3: string;
  ulaw: string;
};

export type ClipManifest = {
  version: number;
  locale: Locale;
  provider: string;
  voice: string;
  rate: string;
  entries: Record<string, ClipManifestEntry>;
};

export function clipsDir(locale: Locale): string {
  return path.join(process.cwd(), "public", "clips", locale);
}

export function loadClipManifest(locale: Locale): ClipManifest | null {
  const file = path.join(clipsDir(locale), "manifest.json");
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8")) as ClipManifest;
}

export function manifestEntryFor(
  locale: Locale,
  promptId: string,
  spoken: string,
  voices: VoicesFile = loadVoices(locale),
): ClipManifestEntry {
  const hash = clipContentHash({
    locale,
    provider: "azure",
    voice: voices.azure.voice,
    rate: voices.azure.rate,
    text: spoken,
  });
  return {
    promptId,
    spoken,
    hash,
    mp3: `${promptId}.mp3`,
    ulaw: `${promptId}.ulaw`,
  };
}

export function readClipBytes(locale: Locale, promptId: string, kind: "mp3" | "ulaw"): Buffer | null {
  const m = loadClipManifest(locale);
  const entry = m?.entries[promptId];
  if (!entry) return null;
  const file = path.join(clipsDir(locale), kind === "mp3" ? entry.mp3 : entry.ulaw);
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file);
}