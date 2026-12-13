/** Demo-only clock override (SAHARA_DEMO_CLOCK ISO string). */
export function demoNow(): Date {
  const raw = process.env.SAHARA_DEMO_CLOCK?.trim();
  if (raw) {
    const t = Date.parse(raw);
    if (!Number.isNaN(t)) return new Date(t);
  }
  return new Date();
}

export function advanceDemoClock(ms: number): Date {
  const next = new Date(demoNow().getTime() + ms);
  process.env.SAHARA_DEMO_CLOCK = next.toISOString();
  return next;
}