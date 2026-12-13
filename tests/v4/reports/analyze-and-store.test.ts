import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/v4/runtime/providers", () => ({
  getProviderConfig: vi.fn(async () => null),
  reserveSpend: vi.fn(async () => true),
}));

import { clearStoreSlotsForTests } from "@/lib/server/store";
import { analyzeReportWithGemini, fallbackCarePlan, SAMPLE_CLINICAL_REPORT } from "@/v4/reports/analyze";
import { activateCarePlan, getActiveCarePlan, updateWhatsAppSchedule } from "@/v4/reports/store";
import { POST as analyzeRoute } from "@/app/api/v4/reports/analyze/route";
import { GET as getCarePlanRoute, POST as postCarePlanRoute } from "@/app/api/v4/reports/care-plan/route";

let tmpDir: string;
const prevDataDir = process.env.DATA_DIR;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-reports-test-"));
  process.env.DATA_DIR = tmpDir;
  clearStoreSlotsForTests();
});

afterEach(() => {
  clearStoreSlotsForTests();
  if (prevDataDir === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = prevDataDir;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("analyzeReportWithGemini", () => {
  it("returns structured Gemini 2.5 Flash care plan and sends multimodal inlineData", async () => {
    const mockPlan = fallbackCarePlan();
    const fetchImpl = vi.fn(async (url: unknown, init?: RequestInit) => {
      expect(String(url)).toContain("gemini-2.5-flash:generateContent");
      const body = JSON.parse(String(init?.body));
      expect(body.contents[0].parts).toHaveLength(2);
      expect(body.contents[0].parts[1].inlineData).toEqual({
        mimeType: "image/png",
        data: "iVBORw0KGgo=",
      });
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify(mockPlan) }] } }],
        }),
        { status: 200 },
      );
    });

    const result = await analyzeReportWithGemini(
      {
        notes: "Week 3 knee flexion 95 deg",
        fileName: "knee-report.png",
        mimeType: "image/png",
        fileBase64: "iVBORw0KGgo=",
      },
      { apiKey: "test-key", fetch: fetchImpl as unknown as typeof fetch },
    );

    expect(result.source).toBe("gemini");
    expect(result.plan.patientSummary).toContain("Shyam Sundar Prasad");
    expect(result.plan.precautions.some((p) => p.includes("Stop-9"))).toBe(true);
    expect(result.plan.exercises.length).toBeGreaterThanOrEqual(3);
    expect(result.plan.callSchedule.map((s) => s.time)).toContain("08:00");
    expect(result.plan.whatsappSchedule.weeklySummaryDay).toBe("Sunday");
  });

  it("falls back cleanly when GEMINI_API_KEY is missing or rate-limited (429)", async () => {
    const noKey = await analyzeReportWithGemini({ useSample: true }, { apiKey: null });
    expect(noKey.source).toBe("fallback");
    expect(noKey.plan.clinicianName).toContain("Dr. Neha Mehta");
    expect(noKey.plan.exercises.length).toBeGreaterThanOrEqual(3);

    const rateLimited = await analyzeReportWithGemini(
      { notes: SAMPLE_CLINICAL_REPORT.notes },
      {
        apiKey: "test-key",
        fetch: (async () => new Response("rate limit", { status: 429 })) as unknown as typeof fetch,
      },
    );
    expect(rateLimited.source).toBe("fallback");
    expect(rateLimited.plan.callSchedule).toHaveLength(2);
  });
});

describe("care plan store & API routes", () => {
  it("persists activated care plan, call times, and WhatsApp cadence in store", () => {
    const plan = fallbackCarePlan();
    plan.callSchedule[0]!.time = "08:15";
    plan.whatsappSchedule.weeklySummaryTime = "19:30";

    const saved = activateCarePlan(plan, { source: "fallback", reportFileName: "week3.pdf" });
    expect(saved.id).toBeTruthy();

    const active = getActiveCarePlan();
    expect(active.carePlan?.reportTitle).toBe(plan.reportTitle);
    expect(active.carePlan?.callSchedule[0]?.time).toBe("08:15");
    expect(active.whatsappSchedule.weeklySummaryTime).toBe("19:30");

    const updatedWa = updateWhatsAppSchedule({
      ...active.whatsappSchedule,
      postSessionUpdate: false,
    });
    expect(updatedWa.postSessionUpdate).toBe(false);
    expect(getActiveCarePlan().whatsappSchedule.postSessionUpdate).toBe(false);
  });

  it("POST /api/v4/reports/analyze handles 1-tap sample and rejects empty payloads", async () => {
    const emptyReq = new Request("http://localhost:3000/api/v4/reports/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
      body: JSON.stringify({}),
    });
    const emptyRes = await analyzeRoute(emptyReq);
    expect(emptyRes.status).toBe(400);

    const sampleReq = new Request("http://localhost:3000/api/v4/reports/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
      body: JSON.stringify({ useSample: true }),
    });
    const sampleRes = await analyzeRoute(sampleReq);
    expect(sampleRes.status).toBe(200);
    const body = (await sampleRes.json()) as { plan: { patientSummary: string; exercises: unknown[] } };
    expect(body.plan.patientSummary).toContain("Papa ji");
    expect(body.plan.exercises.length).toBeGreaterThanOrEqual(3);
  });

  it("GET/POST /api/v4/reports/care-plan activates and returns persisted plan", async () => {
    const plan = fallbackCarePlan();
    const postReq = new Request("http://localhost:3000/api/v4/reports/care-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: "http://localhost:3000" },
      body: JSON.stringify({ plan, source: "fallback" }),
    });
    const postRes = await postCarePlanRoute(postReq);
    expect(postRes.status).toBe(200);

    const getRes = await getCarePlanRoute();
    expect(getRes.status).toBe(200);
    const loaded = (await getRes.json()) as { carePlan: { reportTitle: string } | null };
    expect(loaded.carePlan?.reportTitle).toBe(plan.reportTitle);
  });
});
