import manifest from "../../public/media/manifest.json";
import type { UiLocale } from "@/lib/i18n/types";

export type MediaAssetId =
  | "hero-16x9"
  | "hero-4x5"
  | "family-update"
  | "seated-march"
  | "sikh-punjab"
  | "keypad-9"
  | "move-ankle-circles"
  | "move-arm-raise"
  | "move-breathing"
  | "move-neck-turn"
  | "move-seated-march"
  | "move-shoulder-roll"
  | "move-sit-to-stand"
  | "hero-loop";

/** Asset ids referenced from application code (manifest is source of truth). */
export const CODE_MEDIA_IDS = [
  "hero-16x9",
  "hero-4x5",
  "family-update",
  "keypad-9",
  "sikh-punjab",
  "seated-march",
  "move-ankle-circles",
  "move-arm-raise",
  "move-breathing",
  "move-neck-turn",
  "move-seated-march",
  "move-shoulder-roll",
  "move-sit-to-stand",
  "hero-loop",
] as const satisfies readonly MediaAssetId[];

type ManifestFile = {
  path: string;
  width: number;
  height: number;
  bytes?: number;
};

export type MediaAssetRecord = {
  id: string;
  kind: "image" | "illustration" | "video";
  files?: ManifestFile[];
  vector?: string | null;
  alt: { en: string; hi: string };
  page?: string;
  section?: string;
  ai_generated?: boolean;
  decorative?: boolean;
  path?: string;
  poster?: string;
  width?: number;
  height?: number;
};

const assetsById = new Map<string, MediaAssetRecord>(
  manifest.assets.map((a) => [a.id, a as MediaAssetRecord]),
);

export function getMediaAsset(id: string): MediaAssetRecord | undefined {
  return assetsById.get(id);
}

export function mediaPublicPath(relative: string): string {
  return `/media/${relative.replace(/^\/?media\//, "")}`;
}

/** Bilingual alt: hi UI uses hi; English UI uses en; other locales fall back to en. */
export function mediaAlt(id: string, locale: UiLocale): string {
  const asset = getMediaAsset(id);
  if (!asset) return "";
  if (asset.decorative) return "";
  if (locale === "hi" || locale === "hi-Latn") return asset.alt.hi || asset.alt.en;
  return asset.alt.en || asset.alt.hi;
}

export function primaryRasterFile(id: string, density: "1x" | "2x" = "1x"): ManifestFile | undefined {
  const asset = getMediaAsset(id);
  if (!asset?.files?.length) return undefined;
  const webp = asset.files.find((f) => f.path.includes(`@${density}.webp`));
  return webp ?? asset.files.find((f) => f.path.includes(`@${density}`));
}

export function rasterSrcSet(id: string, format: "avif" | "webp"): string | undefined {
  const asset = getMediaAsset(id);
  if (!asset?.files?.length) return undefined;
  const one = asset.files.find((f) => f.path.includes("@1x.") && f.path.endsWith(`.${format}`));
  const two = asset.files.find((f) => f.path.includes("@2x.") && f.path.endsWith(`.${format}`));
  if (!one) return undefined;
  const parts = [`${mediaPublicPath(one.path)} 1x`];
  if (two) parts.push(`${mediaPublicPath(two.path)} 2x`);
  return parts.join(", ");
}

export const MEDIA_MANIFEST = manifest;