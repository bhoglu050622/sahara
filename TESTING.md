# Manual testing checklist

## Sandbox evaluators (no OTP)

1. `docker compose up --build` → http://localhost:3000
2. Landing → **बुज़ुर्ग के रूप में आज़माएँ** → accept call → speak in Chrome (hi-IN).
3. Landing → **परिवार डैशबोर्ड देखें** → dashboard, WhatsApp, Settings → Integrations.

## Full product path

1. Sign up (elder) → OTP `123456` → onboarding → elder home → session.
2. Sign up (family) → link code `482916` → alert quick reply on urgent message.
3. Red-flag: say “chakkar aa raha hai” during session; family sees urgent alert.

## Automated

```bash
npm test
npm run lint && npm run build
```

Screenshots (with server on 43123):

```bash
PORT=43123 npm start
BASE_URL=http://127.0.0.1:43123 OUT_DIR=/opt/cursor/artifacts node scripts/product-flow.mjs
```