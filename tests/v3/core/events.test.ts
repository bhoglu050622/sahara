import { describe, expect, it } from "vitest";
import { emit, recent, subscribe } from "@/v3/core/events";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore } from "@/lib/server/store";
import { runWithStoreContext } from "@/lib/server/store-context";

describe("call event bus", () => {
  it("emit never throws when subscriber fails", () => {
    runWithStoreContext({}, () => {
      const store = applyV3Seed(buildSeedData());
      replaceStore(store);
      const callId = store.calls?.[0]?.id ?? "v3-call-fallback";
      const seen: string[] = [];
      const off = subscribe((e) => {
        seen.push(e.kind);
        throw new Error("subscriber boom");
      });
      expect(() => emit(callId, "fake", { kind: "step.started" })).not.toThrow();
      expect(seen).toContain("step.started");
      off();
      expect(recent("demo-elder-papa-ji", 5).length).toBeGreaterThan(0);
    });
  });
});