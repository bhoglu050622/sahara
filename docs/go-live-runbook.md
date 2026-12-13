# WP-22 go-live runbook (pointer)

Detailed steps live in **[GO-LIVE.md](./GO-LIVE.md)**.

Quick commands (local readiness only until Aman's GO):

```bash
npm run gate
npm run build
npm run go-live-check
npm run preflight -- --target=local   # before deploy planning
npm run preflight -- --target=live    # after live env is set on hosts
```

Deploy, reseed (`--i-have-amans-ok`), and Railway/Vercel CLI actions are **manual** and documented in `GO-LIVE.md`.