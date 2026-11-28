"use client";

import { useCallback, useEffect, useState } from "react";
import type { Alert, Elder, ProviderStatus, SessionRecord, WhatsAppMessage } from "@/lib/types";

export interface AppState {
  elder: Elder;
  seededAt: string;
  sessions: SessionRecord[];
  messages: WhatsAppMessage[];
  alerts: Alert[];
  providers: ProviderStatus[];
}

export function useAppState() {
  const [data, setData] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      setData(await res.json());
      setError(null);
    } catch (err) {
      setError((err as Error).message || "Could not load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch on mount; refresh() only sets state after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  return { data, error, loading, refresh };
}
