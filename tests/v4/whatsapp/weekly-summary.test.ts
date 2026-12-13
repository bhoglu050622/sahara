import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/v4/runtime/providers", () => ({
  getProviderConfig: vi.fn(async () => null),
  reserveSpend: vi.fn(async () => true),
}));

import { clearStoreSlotsForTests, readStore } from "@/lib/server/store";
import { generateWeeklySummary, normalizeWeeklyLanguage } from "@/v4/whatsapp/weekly-summary";
import { POST as weeklySummaryRoute } from "@/app/api/v4/whatsapp/weekly-summary/route";
import { GET as getScheduleRoute, POST as postScheduleRoute } from "@/app/api/v4/whatsapp/schedule/route";

let tmpDir: string;
const prevDataDir = process.env.DATA_DIR;
const prevWa = process.env.SAHARA_FAMILY_WHATSAPP;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-wa-weekly-test-"));
  process.env.DATA_DIR = tmpDir;
  process.env.SAHARA_FAMILY_WHATSAPP = "dry_run";
  clearStoreSlotsForTests();
});

afterEach(() => {
  clearStoreSlotsForTests();
  if (prevDataDir === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = prevDataDir;
  if (prevWa === undefined) delete process.env.SAHARA_FAMILY_WHATSAPP;
  else process.env.SAHARA_FAMILY_WHATSAPP = prevWa;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("AI WhatsApp weekly summary generator", () => {
  it("supports English, Hindi, Hinglish, and regional languages from the 12-language registry", async () => {
    expect(normalizeWeeklyLanguage("hinglish").code).toBe("hinglish");
    expect(normalizeWeeklyLanguage("hi-IN").native).toBe("हिन्दी");
    expect(normalizeWeeklyLanguage("ta-IN").native).toBe("தமிழ்");

    const hi = await generateWeeklySummary({ language: "hi-IN" }, { apiKey: null });
    expect(hi.source).toBe("fallback");
    expect(hi.rohitMessage).toContain("नमस्ते रोहित");
    expect(hi.physioMessage).toContain("Dr. Neha Mehta");

    const ta = await generateWeeklySummary({ language: "ta-IN" }, { apiKey: null });
    expect(ta.rohitMessage).toContain("வணக்கம் அப்பா");

    const en = await generateWeeklySummary({ language: "en-IN" }, { apiKey: null });
    expect(en.rohitMessage).toContain("Weekly Sahara Summary");
    expect(en.metrics.repCompletionRate).toBeGreaterThan(0);
  });

  it("uses Gemini when API key is configured", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      headline: "Steady Week-3 progress for Papa ji",
                      mobilityTrend: "Knee comfort steadily improving",
                      doctorFocus: "Review 95 degree flexion with Dr. Neha Mehta",
                      rohitMessage: "Namaste Rohit — Papa ji completed 6/7 days with steady pace.",
                      physioMessage: "Weekly note: 6/7 days completed, 94% reps, 1 calm Stop-9 pause.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const out = await generateWeeklySummary(
      { language: "hinglish" },
      { apiKey: "k", fetch: fetchImpl as unknown as typeof fetch },
    );
    expect(out.source).toBe("gemini");
    expect(out.rohitMessage).toContain("Namaste Rohit");
    expect(out.rohitMessage).toContain("doctor nahi");
  });

  it("strictly respects SAHARA_FAMILY_WHATSAPP=dry_run and never fires live sends", async () => {
    const send = vi.fn();
    const beforeCount = readStore().messages.length;

    const out = await generateWeeklySummary(
      { language: "hinglish", action: "queue" },
      { apiKey: null, send },
    );

    expect(send).not.toHaveBeenCalled();
    expect(out.deliveryMode).toBe("dry_run");
    expect(out.queued).toBe(true);
    expect(out.sent).toBe(false);
    expect(out.reason).toBe("dry_run");
    expect(readStore().messages.length).toBe(beforeCount + 1);
    expect(readStore().messages[0]?.status).toBe("simulated");
  });

  it("sends live only when decision explicitly allows live delivery", async () => {
    const send = vi.fn(async () => ({ ok: true, providerMessageId: "SM-weekly-1", request: { url: "", form: {} } }));
    const out = await generateWeeklySummary(
      { language: "en-IN", action: "queue" },
      {
        apiKey: null,
        decide: () => ({ send: true, reason: "live", to: "+919876543210" }),
        send,
      },
    );
    expect(send).toHaveBeenCalledOnce();
    expect(out.sent).toBe(true);
    expect(out.providerMessageId).toBe("SM-weekly-1");
  });

  it("route handlers generate weekly summary and persist WhatsApp schedule", async () => {
    const genReq = new Request("http://localhost:3000/api/v4/whatsapp/weekly-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
      body: JSON.stringify({ language: "hinglish", action: "queue", includePhysio: true }),
    });
    const genRes = await weeklySummaryRoute(genReq);
    expect(genRes.status).toBe(200);
    const genBody = (await genRes.json()) as { queued: boolean; sent: boolean; deliveryMode: string };
    expect(genBody.queued).toBe(true);
    expect(genBody.sent).toBe(false);
    expect(genBody.deliveryMode).toBe("dry_run");

    const schedReq = new Request("http://localhost:3000/api/v4/whatsapp/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
      body: JSON.stringify({
        postSessionUpdate: true,
        weeklySummaryEnabled: true,
        weeklySummaryDay: "Sunday",
        weeklySummaryTime: "19:00",
        includePhysio: false,
        preferredLanguage: "hi-IN",
      }),
    });
    const schedRes = await postScheduleRoute(schedReq);
    expect(schedRes.status).toBe(200);

    const getRes = await getScheduleRoute();
    expect(getRes.status).toBe(200);
    const getBody = (await getRes.json()) as { whatsappSchedule: { includePhysio: boolean; preferredLanguage: string } };
    expect(getBody.whatsappSchedule.includePhysio).toBe(false);
    expect(getBody.whatsappSchedule.preferredLanguage).toBe("hi-IN");
  });
});
