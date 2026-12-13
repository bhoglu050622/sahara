import { describe, expect, it } from "vitest";
import {
  loadOpenMeteoFixture,
  parseAirQualityMaxAqi,
  parseForecastMaxTemp,
  parseGeocodeResponse,
} from "@/v3/context/open-meteo";

describe("Open-Meteo parsers", () => {
  it("parses saved fixture JSON", () => {
    const geo = loadOpenMeteoFixture("open-meteo-geocode.json");
    const loc = parseGeocodeResponse(geo);
    expect(loc?.name).toBe("Bengaluru");

    const air = loadOpenMeteoFixture("open-meteo-air.json");
    expect(parseAirQualityMaxAqi(air)).toBe(82);

    const forecast = loadOpenMeteoFixture("open-meteo-forecast.json");
    expect(parseForecastMaxTemp(forecast)).toBe(28);
  });
});