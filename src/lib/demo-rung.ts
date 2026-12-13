import { getSaharaEnv } from "@/lib/env";
import { exotelIvrStageChipActive } from "@/lib/server/exotel-ivr";

export type DemoRung = 0 | 1 | 2 | 3;
export type PrototypeChipKind = "live" | "browser" | "replay" | "keypad";

function parseDemoRung(): DemoRung {
  const raw = process.env.SAHARA_DEMO_RUNG?.trim();
  const n = raw ? Number.parseInt(raw, 10) : Number.NaN;
  if (n === 0 || n === 1 || n === 2 || n === 3) return n;
  return getSaharaEnv().mode === "live" ? 1 : 2;
}

export function prototypeChipFromRung(rung: DemoRung): PrototypeChipKind {
  if (rung === 0) {
    if (exotelIvrStageChipActive()) return "keypad";
    return "live";
  }
  if (rung === 3) return "replay";
  return "browser";
}

export function getDemoRungSnapshot() {
  const rung = parseDemoRung();
  const chip = prototypeChipFromRung(rung);
  const env = getSaharaEnv();
  return {
    rung,
    chip,
    mode: env.mode,
    liveCallReady: Boolean(env.VOBIZ_AUTH_ID && env.VOBIZ_AUTH_TOKEN),
  };
}