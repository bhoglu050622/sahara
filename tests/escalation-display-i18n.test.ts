import { describe, expect, it } from "vitest";
import { localizeEscalationDetail, buildEscalationTimelineRows } from "@/lib/escalation-display";
import type { Alert } from "@/lib/types";

describe("escalation ladder copy", () => {
  it("localises seeded WhatsApp ladder detail for Hindi family UI", () => {
    expect(localizeEscalationDetail("Urgent alert to Rohit (demo inbox)", "hi")).toBe("रोहित को ज़रूरी अलर्ट (डेमो)");
  });

  it("keeps English detail on en-IN UI", () => {
    expect(localizeEscalationDetail("Urgent alert to Rohit (sandbox)", "en-IN")).toBe("Urgent alert to Rohit (demo)");
  });

  it("uses romanised Hindi step labels when msgLocale is hi-Latn", () => {
    const alert: Alert = {
      id: "a2",
      elderId: "e1",
      sessionId: "s1",
      severity: "urgent",
      reason: "test",
      quote: "test quote",
      createdAt: new Date().toISOString(),
      acknowledged: false,
      ladder: [
        {
          step: "primary_whatsapp",
          scheduledAt: new Date().toISOString(),
          executedAt: new Date().toISOString(),
          channel: "whatsapp",
          detail: "Urgent alert to Rohit (sandbox)",
        },
      ],
    };
    const rows = buildEscalationTimelineRows(alert, "hi-Latn");
    expect(rows[0]?.label).toMatch(/Turant/i);
    expect(rows[0]?.label).not.toMatch(/[\u0900-\u097F]/);
    expect(rows[0]?.detail).toBe("Rohit ko zaroori alert (demo)");
  });

  it("uses Hindi step labels when msgLocale is hi", () => {
    const alert: Alert = {
      id: "a1",
      elderId: "e1",
      sessionId: "s1",
      severity: "urgent",
      reason: "test",
      quote: "test quote",
      createdAt: new Date().toISOString(),
      acknowledged: false,
      ladder: [
        {
          step: "primary_whatsapp",
          scheduledAt: new Date().toISOString(),
          executedAt: new Date().toISOString(),
          channel: "whatsapp",
          detail: "Urgent alert to Rohit (sandbox)",
        },
      ],
    };
    const rows = buildEscalationTimelineRows(alert, "hi");
    expect(rows[0]?.label).toContain("मुख्य");
    expect(rows[0]?.detail).toContain("ज़रूरी अलर्ट");
  });
});
import { painLabelFor } from "@/lib/summary";
describe("pain label follows the UI script", () => {
  it("maps each UI locale to its own script", () => {
    expect(painLabelFor("medium", "en-IN")).toBe("Some");
    expect(painLabelFor("medium", "hi-Latn")).toBe("thoda");
    expect(painLabelFor("medium", "pa")).toBe("ਥੋੜ੍ਹਾ");
    expect(painLabelFor("medium", "hi")).toBe("थोड़ा");
  });
});
