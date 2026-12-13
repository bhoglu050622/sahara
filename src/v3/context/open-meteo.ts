import { readFileSync } from "node:fs";
import path from "node:path";

export type GeoResult = { latitude: number; longitude: number; name: string };

export function parseGeocodeResponse(body: unknown): GeoResult | null {
  const results = (body as { results?: { latitude: number; longitude: number; name: string }[] }).results;
  const first = results?.[0];
  if (!first) return null;
  return { latitude: first.latitude, longitude: first.longitude, name: first.name };
}

export function parseAirQualityMaxAqi(body: unknown): number | undefined {
  const daily = (body as { daily?: { us_aqi_max?: number[] } }).daily;
  const max = daily?.us_aqi_max?.[0];
  if (typeof max === "number") return max;
  const hourly = (body as { hourly?: { us_aqi?: number[] } }).hourly;
  const vals = hourly?.us_aqi;
  if (!vals?.length) return undefined;
  return Math.max(...vals);
}

export function parseForecastMaxTemp(body: unknown): number | undefined {
  const daily = (body as { daily?: { temperature_2m_max?: number[] } }).daily;
  const t = daily?.temperature_2m_max?.[0];
  return typeof t === "number" ? Math.round(t) : undefined;
}

export function loadOpenMeteoFixture(name: string): unknown {
  const file = path.join(process.cwd(), "src/v3/context/fixtures", name);
  return JSON.parse(readFileSync(file, "utf8"));
}

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  return res.json();
}

export async function fetchOpenMeteoContext(city: string, date: string): Promise<{
  aqi?: number;
  tempMaxC?: number;
  resolvedCity?: string;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const geo = await fetchJson(
      `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
      controller.signal,
    );
    const loc = parseGeocodeResponse(geo);
    if (!loc) return {};
    const air = await fetchJson(
      `${AIR_URL}?latitude=${loc.latitude}&longitude=${loc.longitude}&hourly=us_aqi&timezone=Asia%2FKolkata&start_date=${date}&end_date=${date}`,
      controller.signal,
    );
    const forecast = await fetchJson(
      `${FORECAST_URL}?latitude=${loc.latitude}&longitude=${loc.longitude}&daily=temperature_2m_max&timezone=Asia%2FKolkata&start_date=${date}&end_date=${date}`,
      controller.signal,
    );
    return {
      resolvedCity: loc.name,
      aqi: parseAirQualityMaxAqi(air),
      tempMaxC: parseForecastMaxTemp(forecast),
    };
  } finally {
    clearTimeout(timer);
  }
}