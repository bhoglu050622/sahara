import { describe, expect, it } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { buildUrgentAlertMessage } from "@/lib/summary";

describe("emergency number", () => {
  it("tells the family to call 112, the same number the elder sees", () => {
    const data = buildSeedData();
    const elder = data.elders[0];
    const flagged = data.sessions.find((s) => s.redFlag);
    expect(flagged).toBeDefined();
    const msg = buildUrgentAlertMessage(elder, flagged!);
    expect(msg).toContain("112");
    expect(msg).not.toContain("108");
  });
});
