import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  assertHealthReportHasNoSecrets,
  buildHealthReport,
  type HealthDeps,
} from "@/v4/health/report";

describe("GET /api/v4/health report builder", () => {
  it("matches the public shape and reports Papa ji clips re-rendered", () => {
    const report = buildHealthReport();
    expect(report.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(report.runtime.env).toMatch(/production|development/);
    expect(typeof report.ok).toBe("boolean");
    expect(report.providers.sarvam).toMatchObject({
      configured: expect.any(Boolean),
      source: expect.stringMatching(/vault|env|none/),
      status: expect.stringMatching(/ready|missing/),
    });
    expect(report.offlineAssets.clips.total).toBe(14);
    expect(report.offlineAssets.clips.pendingRerender).toBe(0);
    expect(report.offlineAssets.clips.status).toBe("rerendered-papa-ji");
    expect(report.offlineAssets.mediapipe.poseModel).toBe(true);
    expect(report.offlineAssets.mediapipe.wasm).toBe(true);
    expect(report.offlineAssets.mediapipe.files.length).toBeGreaterThan(0);
  });

  it("never echoes env secret values", () => {
    const secret = "sk_test_SECRETVALUE123";
    vi.stubEnv("SARVAM_API_KEY", secret);
    vi.stubEnv("GEMINI_API_KEY", secret);
    vi.stubEnv("MUSE_API_KEY", secret);
    vi.stubEnv("META_WHATSAPP_TOKEN", secret);
    try {
      const report = buildHealthReport();
      assertHealthReportHasNoSecrets(report, [secret]);
      const json = JSON.stringify(report);
      expect(json).not.toContain("SECRETVALUE");
      expect(json).not.toContain("sk_test");
      expect(report.providers.sarvam.source).toBe("env");
      expect(report.providers.sarvam.status).toBe("ready");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("reports pending-sarvam-key when Sarvam env is absent but legacy clips remain", () => {
    const deps: HealthDeps = {
      // Empty dir: no manifests, so all 14 legacy clips count as pending.
      cwd: mkdtempSync(join(tmpdir(), "sahara-health-")),
      env: { ...process.env, SARVAM_API_KEY: "" },
      vaultConfigured: () => false,
      now: () => new Date("2026-12-12T00:00:00.000Z"),
    };
    const report = buildHealthReport(deps);
    expect(report.offlineAssets.clips.pendingRerender).toBeGreaterThan(0);
    expect(report.providers.sarvam.status).toBe("missing");
    expect(report.offlineAssets.clips.status).toBe("pending-sarvam-key");
  });
});