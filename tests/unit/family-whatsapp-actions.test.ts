import { describe, expect, it } from "vitest";
import { parseFamilyIntent, parseTime } from "@/lib/server/whatsapp/family-actions";
import { renderWaBody } from "@/v3/messaging/wa-templates";

describe("family WhatsApp intents", () => {
  it.each([
    ["call again", "recall"],
    ["recall Papa", "recall"],
    ["ring him now", "recall"],
    ["dobara call karo", "recall"],
    ["haan", "yes"],
    ["yes", "yes"],
    ["what was the problem?", "why"],
    ["why did it disconnect?", "why"],
    ["kya hua?", "why"],
    ["what happened", "why"],
    ["reschedule to 6pm", "reschedule"],
    ["call at 7:30 pm", "reschedule"],
    ["kal subah 8 baje", "reschedule"],
  ])("%s → %s", (text, kind) => {
    expect(parseFamilyIntent(text).kind).toBe(kind);
  });
  it("parses times", () => {
    expect(parseTime("reschedule to 6pm")).toBe("18:00");
    expect(parseTime("call at 7:30 pm")).toBe("19:30");
    expect(parseTime("kal subah 8 baje")).toBe("08:00");
    expect(parseTime("shaam 6 baje")).toBe("18:00");
  });
  it("renders the early-disconnect message", () => {
    const body = renderWaBody("disconnected", "en", { seconds: 55, name: "Papa ji" });
    expect(body).toContain("~55s");
    expect(body).toContain("call again");
    expect(body).not.toContain("{");
  });
});
