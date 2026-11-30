import { describe, expect, it } from "vitest";
import { eventLabelHi, eventModeHi } from "@/lib/event-labels";
import { placeCall } from "@/lib/server/providers";
import { buildSeedData } from "@/lib/server/seed";

describe("Hindi wording for server-side provider text", () => {
  it("translates every event-log label the server writes", () => {
    for (const l of [
      "Daily WhatsApp summary to family",
      "URGENT WhatsApp alert to family",
      "Optional summary wording polish (skipped — using template)",
      "Outbound morning call to Taya ji",
      "Outbound call to Amma ji",
      "Demo mode: this is exactly what would be sent",
    ]) {
      expect(eventLabelHi(l)).toMatch(/[\u0900-\u097F]/);
    }
    expect(eventLabelHi("Outbound morning call to Taya ji")).toContain("Taya ji");
    expect(eventModeHi("mock")).toBe("डेमो");
  });

  it("the sandbox call detail has a Hindi version for the ringing screen", async () => {
    const r = await placeCall(buildSeedData().elders[0]);
    expect(r.detail).toMatch(/Demo mode/);
    expect(r.detailHi).toMatch(/डेमो मोड/);
  });
});
