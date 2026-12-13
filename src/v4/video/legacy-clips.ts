/**
 * Clips whose audio still said the old salutation. All 14 hi/pa clips were re-rendered
 * with live Sarvam Bulbul saying "Papa ji" on 12 Dec 2026, so nothing is skipped now.
 * Add a promptId here only if its audio and manifest text disagree again.
 */
export const LEGACY_NAME_CLIP_IDS = new Set<string>([]);

export function isLegacyNameClip(promptId: string): boolean {
  return LEGACY_NAME_CLIP_IDS.has(promptId);
}
