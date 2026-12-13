import fs from "node:fs";
import path from "node:path";
import type { CallLang, PromptId, SayItem } from "@/v3/contracts";

export function webBaseUrl(): string {
  return (
    process.env.SAHARA_WEB_URL ??
    process.env.WEB_INTERNAL_URL ??
    "http://127.0.0.1:44320"
  ).replace(/\/$/, "");
}

/** Absolute public URL for a pre-rendered prompt clip. */
export function clipUrl(lang: CallLang | string, promptId: PromptId): string {
  const base = webBaseUrl();
  const locale = lang === "en" ? "en-IN" : lang;
  return `${base}/clips/${locale}/${promptId}.mp3`;
}

export function commonClipUrl(relative: string): string {
  const base = webBaseUrl();
  const path = relative.startsWith("/") ? relative : `/${relative}`;
  return `${base}${path}`;
}

export function sayToClipUrl(item: SayItem, lang: CallLang): string {
  if (item.clipUrl?.startsWith("http")) return item.clipUrl;
  if (item.clipUrl) return `${webBaseUrl()}${item.clipUrl.startsWith("/") ? "" : "/"}${item.clipUrl}`;
  return clipUrl(lang, item.promptId);
}

export function manifestEntry(promptId: string, langs: CallLang[] = ["hi", "pa", "en"]): Record<string, string | "missing"> {
  const root = path.join(process.cwd(), "public", "clips");
  const out: Record<string, string | "missing"> = {};
  for (const lang of langs) {
    const locale = lang === "en" ? "en-IN" : lang;
    const file = path.join(root, locale, `${promptId}.mp3`);
    out[lang] = fs.existsSync(file) ? clipUrl(lang, promptId) : "missing";
  }
  return out;
}