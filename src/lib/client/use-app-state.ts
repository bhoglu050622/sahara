"use client";

import { useCallback, useEffect, useState } from "react";
import type { Alert, ConsentRecord, Elder, ProviderStatus, SessionRecord, User, WhatsAppMessage } from "@/lib/types";

export interface AppState {
  user?: User;
  elder: Elder;
  consent?: ConsentRecord | null;
  seededAt: string;
  sessions: SessionRecord[];
  messages: WhatsAppMessage[];
  alerts: Alert[];
  providers: ProviderStatus[];
  /** Elder accounts only: the 6-digit code family members use to link. */
  inviteCode?: string | null;
}

/**
 * Loads /api/state. Pass pollMs on screens that should update by themselves (family dashboard,
 * WhatsApp view, elder home), so a red flag or a family reply shows up without a manual reload.
 */
export function useAppState({ pollMs }: { pollMs?: number } = {}) {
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

  useEffect(() => {
    if (!pollMs) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, pollMs);
    return () => clearInterval(timer);
  }, [pollMs, refresh]);

  return { data, error, loading, refresh };
}
