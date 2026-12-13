export type ForcedDataState = "loading" | "empty" | "error";
export type DataScreenPhase = ForcedDataState | "ready";

export function parseForcedDataState(query: string | URLSearchParams): ForcedDataState | null {
  const params = typeof query === "string" ? new URLSearchParams(query.startsWith("?") ? query : `?${query}`) : query;
  const raw = params.get("state");
  if (raw === "loading" || raw === "empty" || raw === "error") return raw;
  return null;
}

export function resolveDataScreenPhase(
  forced: ForcedDataState | null,
  live: { loading: boolean; error: string | null; isEmpty: boolean },
): DataScreenPhase {
  if (forced) return forced;
  if (live.loading) return "loading";
  if (live.error) return "error";
  if (live.isEmpty) return "empty";
  return "ready";
}