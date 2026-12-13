import { describe, expect, it } from "vitest";
import { findEnglishCalendarLeaks, findLatinWordRuns } from "@/lib/i18n/latin-runs";

describe("findLatinWordRuns", () => {
  it("ignores allow-listed brands", () => {
    expect(findLatinWordRuns("Sahara · WhatsApp · 112")).toEqual([]);
  });

  it("flags three or more consecutive Latin words", () => {
    expect(findLatinWordRuns("A voice that counts along").length).toBeGreaterThan(0);
  });
});

describe("findEnglishCalendarLeaks", () => {
  it("flags English weekday/month and am/pm on Hindi screens", () => {
    expect(findEnglishCalendarLeaks("Thu, 10 Dec, 7:30 am")).toEqual(
      expect.arrayContaining(["Thu", "Dec", "am"]),
    );
  });

  it("ignores allow-listed brands after stripping", () => {
    expect(findEnglishCalendarLeaks("Sahara · 112")).toEqual([]);
  });
});