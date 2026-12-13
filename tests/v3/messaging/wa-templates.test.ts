import { describe, expect, it } from "vitest";
import { allWaKindsForSnapshot, renderWaBody } from "@/v3/messaging/wa-templates";

describe("WaKind body snapshots", () => {
  const fill = { at: "2026-12-11T02:00:00.000Z", week: 3, done: 2, total: 3, quote: "seene mein dard" };

  for (const kind of allWaKindsForSnapshot()) {
    it(`${kind} en`, () => {
      expect(renderWaBody(kind, "en", fill)).toMatchSnapshot();
    });
    it(`${kind} hi`, () => {
      expect(renderWaBody(kind, "hi", fill)).toMatchSnapshot();
    });
  }
});