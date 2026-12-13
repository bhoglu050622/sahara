import type { ContextSnapshot } from "@/v3/contracts";
import { withV3Store, getRepo } from "@/v3/core/repo";
import { calendarDay } from "@/v3/context/calendar";
import { loadContextFixture } from "@/v3/context/fixtures";
import { now } from "@/v3/context/now";
import { fetchOpenMeteoContext } from "@/v3/context/open-meteo";
import { getSaharaEnv } from "@/lib/env";

function flags(aqi?: number, tempMaxC?: number) {
  return {
    badAir: (aqi ?? 0) > 200,
    heat: (tempMaxC ?? 0) >= 40,
  };
}

function cacheKey(city: string, date: string) {
  return `${city.toLowerCase()}:${date}`;
}

export function contextProvider(): "open-meteo" | "fixture" {
  const raw = process.env.SAHARA_CONTEXT_PROVIDER?.trim().toLowerCase();
  if (raw === "open-meteo") return "open-meteo";
  return "fixture";
}

export async function getContext(
  elderId: string,
  date: string,
  opts?: { fixtureName?: string },
): Promise<ContextSnapshot> {
  const repo = getRepo();
  const ext = repo.data.elderExt?.[elderId];
  const city = ext?.city ?? "Bengaluru";
  const day = calendarDay(date);
  const fetchedAt = now().toISOString();

  const fixtureOverride =
    opts?.fixtureName && getSaharaEnv().mode === "demo" ? loadContextFixture(opts.fixtureName) : null;

  if (fixtureOverride) {
    const { badAir, heat } = flags(fixtureOverride.aqi, fixtureOverride.tempMaxC);
    return {
      elderId,
      date,
      city: fixtureOverride.city,
      aqi: fixtureOverride.aqi,
      tempMaxC: fixtureOverride.tempMaxC,
      badAir,
      heat,
      day,
      source: "fixture",
      fetchedAt,
    };
  }

  if (contextProvider() === "fixture") {
    const fx = loadContextFixture("normal");
    const { badAir, heat } = flags(fx.aqi, fx.tempMaxC);
    return {
      elderId,
      date,
      city,
      aqi: fx.aqi,
      tempMaxC: fx.tempMaxC,
      badAir,
      heat,
      day,
      source: "fixture",
      fetchedAt,
    };
  }

  const key = cacheKey(city, date);
  const cached = repo.contextSnapshots().find((s) => cacheKey(s.city ?? "", s.date) === key);
  if (cached) return { ...cached, elderId, day: day ?? cached.day };

  try {
    const live = await fetchOpenMeteoContext(city, date);
    const aqi = live.aqi;
    const tempMaxC = live.tempMaxC;
    const { badAir, heat } = flags(aqi, tempMaxC);
    const snap: ContextSnapshot = {
      elderId,
      date,
      city: live.resolvedCity ?? city,
      aqi,
      tempMaxC,
      badAir,
      heat,
      day,
      source: "open-meteo",
      fetchedAt,
    };
    withV3Store((data) => {
      data.contextSnapshots = data.contextSnapshots ?? [];
      data.contextSnapshots.push(snap);
    });
    return snap;
  } catch {
    return {
      elderId,
      date,
      city,
      badAir: false,
      heat: false,
      day,
      source: "none",
      fetchedAt,
    };
  }
}

export async function refreshContextForElder(elderId: string, date: string): Promise<ContextSnapshot> {
  return getContext(elderId, date);
}