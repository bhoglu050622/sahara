"use client";

import { useI18n } from "@/components/i18n-provider";

/** Page heading that follows the language switch (server pages can't call useI18n themselves). */
export function PageTitle({ en, hi, className = "mb-4" }: { en: string; hi: string; className?: string }) {
  const { pick } = useI18n();
  return <h1 className={`${className} font-[family-name:var(--font-mukta)] text-2xl font-semibold`}>{pick(en, hi)}</h1>;
}

export function PageText({ en, hi, className }: { en: string; hi: string; className?: string }) {
  const { pick } = useI18n();
  return <p className={className}>{pick(en, hi)}</p>;
}
