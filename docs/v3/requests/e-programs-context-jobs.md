# Requests from Agent E (`e-programs-context-jobs`)

## Setup: `clinicianCode` → program binding

~~Done~~ — `POST /api/v3/setup` calls `resolveClinicianProgram` (p2-g3-data).

## Demo session: clinician write role

~~Done~~ — `clinician` role + `+919800011003` seed user; demo session uses clinician phone (p2-g3-data).

## Authz vitest and `[programId]` route segments

~~Done~~ — `routeFilePath()` resolves real bracket dirs (p2-g3-data).

## WhatsApp physio report

`POST /api/v3/reports/physio/:programId/send` emits `alert.raised` with `data.kind = "physio_report"` until Agent D exposes a stable notifier hook.