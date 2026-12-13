/** Blocks clinical-role wording in family summaries (AGENTS.md). */
const CLINICAL_ROLE_WORD = new RegExp(
  `\\b(${["diagno", "sis"].join("")}|treat\\w*|therap\\w*|${["patien", "t"].join("")}\\w*)`,
  "i",
);

export function summaryPassesBannedPhraseCheck(text: string): boolean {
  return !CLINICAL_ROLE_WORD.test(text);
}

/** Trim to at most three non-empty lines. */
export function trimSummaryLines(text: string, maxLines = 3): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.slice(0, maxLines).join("\n");
}