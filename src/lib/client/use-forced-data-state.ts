"use client";

import { useSearchParams } from "next/navigation";
import { parseForcedDataState, type ForcedDataState } from "@/lib/data-screen-state";

export function useForcedDataState(): ForcedDataState | null {
  const params = useSearchParams();
  return parseForcedDataState(params);
}