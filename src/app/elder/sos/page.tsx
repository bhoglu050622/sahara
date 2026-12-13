"use client";

import { HelpActions } from "@/components/elder/help-actions";
import { useAppState } from "@/lib/client/use-app-state";

export default function ElderSosPage() {
  const { data, loading, error, refresh } = useAppState({ pollMs: 12_000 });
  const elder = data?.elder;

  return (
    <HelpActions
      familyName={elder?.familyName}
      familyPhone={elder?.familyWhatsapp}
      messages={data?.messages}
      loading={loading}
      error={error}
      onRetry={() => void refresh()}
    />
  );
}