import "server-only";
import { reseedV3Canonical } from "@/v3/core/seed-v3";
import { clearEvents } from "@/v4/runtime/bus";
import { writeDemoStore } from "./demo-store";
import { readSettings, writeSettings } from "./settings";

/** Reset demo persistence + v3 canonical seed + SSE buffer. */
export async function resetDemoState(): Promise<void> {
  writeDemoStore();
  reseedV3Canonical();
  clearEvents();
  const s = readSettings();
  writeSettings({ ...s, mode: "demo" });
}