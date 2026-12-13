# Meta WhatsApp template submission copy (WP-17)

Submit in Meta Business Manager for **hi**, **en**, and **pa**:

- `sahara_daily_summary` — daily family exercise summary
- `sahara_safety_alert` — urgent stop; quick reply **Main call kar raha hoon**
- `sahara_missed_call` — elder did not answer

Until approved, the app sends `hello_world` then free-form service text inside the 24 h window (`src/lib/server/whatsapp/templates.ts`).

**needs key:** `META_WHATSAPP_TOKEN`, `META_WHATSAPP_PHONE_NUMBER_ID`, `META_APP_SECRET`, `META_VERIFY_TOKEN` for live round-trip.