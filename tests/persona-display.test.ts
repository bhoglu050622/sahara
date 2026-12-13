import { describe, expect, it } from "vitest";
import {
  displayCity,
  displayElderName,
  displaySalutation,
  formatDailyCallTime,
} from "@/lib/i18n/persona-display";

describe("persona-display", () => {
  it("localises demo salutation and place for Hindi and Punjabi", () => {
    expect(displaySalutation("hi", "Papa ji")).toBe("पापा जी");
    expect(displaySalutation("pa", "Papa ji")).toBe("ਪਾਪਾ ਜੀ");
    expect(displayElderName("hi", "Shyam Sundar Prasad")).toBe("श्याम सुंदर प्रसाद");
    expect(displayCity("hi", "Ludhiana")).toBe("लुधियाना");
    expect(displayCity("pa", "Ludhiana")).toBe("ਲੁਧਿਆਣਾ");
  });

  it("formats daily call time without AM on Hindi UI", () => {
    expect(formatDailyCallTime("hi", "07:30")).toBe("रोज़ सुबह 7:30 बजे");
    expect(formatDailyCallTime("en-IN", "07:30")).toMatch(/7:30 AM/);
  });
});