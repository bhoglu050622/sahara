import { readFileSync } from "node:fs";
import path from "node:path";

export type ContextFixture = {
  city: string;
  aqi: number;
  tempMaxC: number;
};

const FIXTURE_DIR = path.join(process.cwd(), "src/v3/context/fixtures");

export function loadContextFixture(name: string): ContextFixture {
  const file = path.join(FIXTURE_DIR, `${name}.json`);
  return JSON.parse(readFileSync(file, "utf8")) as ContextFixture;
}

export const FIXTURE_NAMES = ["normal", "bad-air", "heat"] as const;