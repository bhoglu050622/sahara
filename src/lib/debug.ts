"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

export type DebugSearchParams = URLSearchParams | { get(name: string): string | null | undefined };

/** True when `?debug=1` or `?debug=true` is present (judge / engineer detail). */
export function isDebug(searchParams: DebugSearchParams): boolean {
  const v = searchParams.get("debug");
  return v === "1" || v === "true";
}

export function useDebug(): boolean {
  const searchParams = useSearchParams();
  return useMemo(() => isDebug(searchParams), [searchParams]);
}