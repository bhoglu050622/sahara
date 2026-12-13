import { formatDateTimeIST } from "@/lib/dates";
import type { UiLocale } from "@/lib/i18n";
import { isEnglishUi, isLatinMarketingUi } from "@/lib/i18n";
import type { ConsentRecord } from "@/lib/types";

const METHOD_LABEL: Record<ConsentRecord["method"], { en: string; hi: string; latn: string }> = {
  voice: { en: "voice", hi: "आवाज़", latn: "awaaz" },
  keypad: { en: "keypad", hi: "कीपैड", latn: "keypad" },
};

/** Labels for the family dashboard consent chip (date + capture method). */
export function consentChipText(consent: ConsentRecord | null, locale: UiLocale): string | null {
  if (!consent || consent.declined || consent.revokedAt || consent.purposes.length === 0) return null;
  const when = formatDateTimeIST(consent.at, locale);
  if (isEnglishUi(locale)) {
    const method = METHOD_LABEL[consent.method].en;
    return `Consent: agreed ${when} (${method})`;
  }
  if (isLatinMarketingUi(locale)) {
    const method = METHOD_LABEL[consent.method].latn;
    return `Sahmati: ${when} (${method})`;
  }
  const method = METHOD_LABEL[consent.method].hi;
  return `सहमति: ${when} (${method})`;
}