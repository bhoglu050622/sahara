# Requests from Agent D (d-family-ai)

## dashboard-state waKind

`src/v3/core/dashboard-state.ts` maps every stored message to `kind: "summary"`. Please surface `waKind` when present on `WhatsAppMessage` (optional field on `StoreData.messages` entries) so the static dashboard matches `/api/v3/messages`.

## Optional `WhatsAppMessage` fields (types)

Please add optional `waKind?: WaKind`, `needsWaLink?: boolean`, `messageLang?: UiLang`, and `waMeUrl?: string` to `WhatsAppMessage` in `src/lib/types.ts` so v3 family messaging metadata is typed without casts.