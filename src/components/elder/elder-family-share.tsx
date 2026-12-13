"use client";

import { useAppState } from "@/lib/client/use-app-state";
import { useI18n } from "@/components/i18n-provider";
import { Loader2 } from "lucide-react";

export function ElderFamilyShare() {
  const { data, loading } = useAppState();
  const { pick, t } = useI18n();

  if (loading) {
    return <Loader2 className="size-6 animate-spin text-ink-2" aria-label={pick("Loading", "लोड हो रहा है")} />;
  }

  if (!data?.inviteCode) return null;

  return (
    <section className="sheet space-y-3 border border-rule bg-paper p-5" aria-labelledby="elder-share-family">
      <h2 id="elder-share-family" className="text-elder font-semibold text-ink">
        {t("elder.shareWithFamily")}
      </h2>
      <p className="text-elder text-ink-2">{t("elder.shareWithFamilyHint")}</p>
      <p
        className="font-mono text-[2.5rem] leading-none tracking-[0.15em] tabular-nums text-ink"
        data-testid="invite-code"
      >
        {data.inviteCode}
      </p>
    </section>
  );
}