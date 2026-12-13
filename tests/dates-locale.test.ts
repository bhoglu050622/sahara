import { describe, expect, it } from "vitest";
import { formatDateTimeIST, formatDayLabel, formatTimeIST } from "@/lib/dates";

/** Fixed winter IST moment: Thu 10 Dec 2026, 07:30 IST */
const ISO = "2026-12-10T02:00:00.000Z";

describe("IST date formatting by UI locale", () => {
  it("uses English short labels for en-IN", () => {
    const s = formatDateTimeIST(ISO, "en-IN");
    expect(s).toMatch(/Dec/);
    expect(s).toMatch(/10/);
    expect(s).toMatch(/7:30/i);
  });

  it("uses Hindi labels for hi UI (no English month or am/pm)", () => {
    const s = formatDateTimeIST(ISO, "hi");
    expect(s).not.toMatch(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/i);
    expect(s).not.toMatch(/\b(?:am|pm)\b/i);
    expect(s).toMatch(/10/);
    expect(s).toMatch(/7:30|७:३०/);
  });

  it("formats day keys for Hindi weekday", () => {
    const s = formatDayLabel("2026-12-10", "hi");
    expect(s).not.toMatch(/\bThu\b/i);
    expect(s).toMatch(/10/);
  });

  it("formats time for Hindi without am/pm", () => {
    const s = formatTimeIST(ISO, "hi");
    expect(s).not.toMatch(/\b(?:am|pm)\b/i);
    expect(s).toMatch(/7:30|७:३०/);
  });
});