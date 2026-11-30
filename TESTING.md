# Manual testing checklist

## Quick path (no OTP)

1. `docker compose up --build`, then open http://localhost:3000
2. Landing → **बुज़ुर्ग के रूप में आज़माएँ** → tap **बोलिए** and speak in Hindi (Chrome).
3. Landing → **परिवार डैशबोर्ड देखें** → dashboard, WhatsApp, Settings → Integrations.

## Full product path

1. Sign up as elder → OTP `123456` → onboarding → elder home → session.
2. Sign up as family → link code `482916` → quick reply on an urgent message.
3. Red flag: say "chakkar aa raha hai" during a session; the family sees an urgent alert.

## Checks

```bash
npm test
npm run lint && npm run build
```

Screenshots (server on port 43123, saved to `./screenshots`):

```bash
PORT=43123 npm start
BASE_URL=http://127.0.0.1:43123 node scripts/product-flow.mjs
```
