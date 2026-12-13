import { describe, expect, it } from "vitest";
import { buildAlertListTitle, stripAlertReasonPrefix } from "@/lib/alert-display";

describe("alert display titles", () => {
  it("strips repeated safety-stop prefixes", () => {
    expect(stripAlertReasonPrefix("सुरक्षा रोक: सीने में दर्द")).toBe("सीने में दर्द");
    expect(stripAlertReasonPrefix("Safety stop: Chest pain")).toBe("Chest pain");
  });

  it("builds one urgent title without doubling सुरक्षा रोक", () => {
    const title = buildAlertListTitle(
      {
        code: "alert.red_flag.tier1",
        params: { category: "chest", quote: "seene mein dard" },
        reason: "",
      },
      "hi",
      "urgent",
      { urgent: "ज़रूरी", note: "ध्यान दें" },
    );
    expect(title).toBe("ज़रूरी: सीने में दर्द");
    expect(title).not.toMatch(/सुरक्षा रोक:.*सुरक्षा रोक/);
  });
});