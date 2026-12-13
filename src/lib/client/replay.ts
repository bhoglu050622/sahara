import type { DemoReplayManifest } from "@/lib/demo/replay-call";
import { activeTranscriptIndexAt } from "@/lib/demo/replay-call";

export type { DemoReplayManifest };
export { activeTranscriptIndexAt };

export const DEMO_REPLAY_JSON_PATH = "/demo/replay-call.json";

export async function fetchDemoReplayManifest(signal?: AbortSignal): Promise<DemoReplayManifest> {
  const res = await fetch(DEMO_REPLAY_JSON_PATH, { cache: "no-store", signal });
  if (!res.ok) throw new Error(`replay manifest ${res.status}`);
  return res.json() as Promise<DemoReplayManifest>;
}