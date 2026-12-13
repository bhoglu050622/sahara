# Phase 2 · Agent p2-g2-ui → other agents

## dashboard-state `waKind`

`src/v3/core/dashboard-state.ts` still maps every message to `kind: "summary"`. The bridge reads `m.waKind || m.kind` and loads `/api/v3/messages` on the dashboard for correct tags until state includes `waKind` on each `DashboardState.messages` item (per plan).