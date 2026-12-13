import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CAST, V4_MEDIA, WEEK_METRICS, WHATSAPP_MORNING_DONE } from "@/v4/contracts";
import { displaySalutation } from "@/lib/i18n/persona-display";

const root = join(process.cwd());

describe("v4 demo cast copy", () => {
  it("uses Papa ji / Rohit / Dr. Neha Mehta from contracts", () => {
    expect(CAST.elder.salutation.en).toBe("Papa ji");
    expect(CAST.son.name.en).toBe("Rohit");
    expect(CAST.son.city).toBe("Bengaluru");
    expect(CAST.physio.name.en).toBe("Dr. Neha Mehta");
  });

  it("matches week metrics on the home story", () => {
    expect(WEEK_METRICS.morningsCompleted).toBe(6);
    expect(WEEK_METRICS.minutesThisWeek).toBe(54);
    expect(WEEK_METRICS.todayPain).toBe(1);
  });

  it("ships WhatsApp morning done line for Rohit", () => {
    expect(WHATSAPP_MORNING_DONE.en).toContain("Papa ji");
    expect(WHATSAPP_MORNING_DONE.en).toContain("1/5");
  });

  it("localises Papa ji in Hindi UI", () => {
    expect(displaySalutation("hi", "Papa ji")).toBe("पापा जी");
  });

  it("home page HTML references v4 hero media and no Taya ji", () => {
    const html = readFileSync(join(root, "public/index.html"), "utf8");
    expect(html).toContain(V4_MEDIA.heroVeranda.src);
    expect(html).toContain("AI · Sarvam STT/TTS");
    expect(html).not.toMatch(/Taya\s*ji/i);
    const siteJs = readFileSync(join(root, "public/shared/site.js"), "utf8");
    expect(siteJs).toContain("data-sahara-mode-pill");
    expect(html).toContain("v4-mode-pill.js");
  });
});