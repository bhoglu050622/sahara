"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { V4HealthReport } from "@/v4/health/report";
import { Reveal, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { AdminCard, AdminGhostButton } from "@/components/pages/admin/admin-ui";

const HEALTH_URL = "/api/v4/health";

type Row = { key: string; label: string; ready: boolean; hint?: string };

function rowsFromReport(h: V4HealthReport): Row[] {
  return [
    {
      key: "vault-master",
      label: "Vault master key (ADMIN_MASTER_KEY)",
      ready: h.runtime.vaultMasterKeyConfigured,
    },
    {
      key: "session-secret",
      label: "Admin session secret",
      ready: h.runtime.sessionSecretConfigured,
    },
    {
      key: "admin-password",
      label: "Admin password hash",
      ready: h.runtime.adminPasswordHashConfigured,
    },
    { key: "sarvam", label: "Sarvam (STT/TTS)", ready: h.providers.sarvam.status === "ready", hint: h.providers.sarvam.source },
    { key: "gemini", label: "Gemini (LLM)", ready: h.providers.gemini.status === "ready", hint: h.providers.gemini.source },
    { key: "muse", label: "Muse.ai video", ready: h.providers.muse.status === "ready", hint: h.providers.muse.source },
    {
      key: "telephony",
      label: "Telephony (Exotel / Vobiz)",
      ready: h.providers.telephony.status === "ready",
      hint: h.providers.telephony.source,
    },
    {
      key: "whatsapp",
      label: "WhatsApp (Meta)",
      ready: h.providers.whatsapp.status === "ready",
      hint: h.providers.whatsapp.source,
    },
    {
      key: "mediapipe-pose",
      label: "MediaPipe pose model on disk",
      ready: h.offlineAssets.mediapipe.poseModel,
    },
    {
      key: "mediapipe-wasm",
      label: "MediaPipe WASM bundles",
      ready: h.offlineAssets.mediapipe.wasm,
    },
    {
      key: "clips-papa-ji",
      label: "Sarvam clips (Papa ji audio)",
      ready: h.offlineAssets.clips.status === "rerendered-papa-ji",
      hint:
        h.offlineAssets.clips.status === "rerendered-papa-ji"
          ? "rerendered"
          : `${h.offlineAssets.clips.pendingRerender} pending re-render`,
    },
  ];
}

export function ReadinessChecklist() {
  const [report, setReport] = useState<V4HealthReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const recheck = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(HEALTH_URL, { cache: "no-store" });
      if (!res.ok) throw new Error("Health check failed");
      const data = (await res.json()) as V4HealthReport;
      setReport(data);
    } catch {
      setError("Could not load readiness check.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void recheck(), 0);
    return () => clearTimeout(t);
  }, [recheck]);

  const rows = report ? rowsFromReport(report) : [];
  const checkedLabel = report
    ? new Intl.DateTimeFormat("en-IN", {
        timeStyle: "short",
        dateStyle: "medium",
        timeZone: "Asia/Kolkata",
      }).format(new Date(report.checkedAt))
    : null;

  return (
    <AdminCard
      className="min-w-0"
      title="Pre-stage readiness"
      description="Green means test-safe. Amber is OK for Test mode — fix before Live on stage."
      actions={
        <AdminGhostButton
          type="button"
          data-testid="readiness-recheck"
          disabled={loading}
          onClick={() => void recheck()}
          className="gap-2"
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : null}
          {loading ? "Checking…" : "Re-check"}
        </AdminGhostButton>
      }
    >
      <section
        data-testid="readiness-checklist"
        aria-labelledby="readiness-heading"
        className="min-w-0"
      >
        <h2 id="readiness-heading" className="sr-only">
          Pre-stage readiness
        </h2>

        {checkedLabel ? (
          <p className="mb-3 font-mono text-caption text-ink-3">Last checked {checkedLabel} IST</p>
        ) : null}

        {error ? (
          <p className="rounded-tile border border-laal/30 bg-laal-50 px-3 py-2 text-body text-laal-dark" role="alert">
            {error}
          </p>
        ) : null}

        {report ? (
          <Reveal>
            <StaggerList className="mt-2 space-y-2">
              {rows.map((row) => (
                <StaggerItem key={row.key}>
                  <div
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-tile border border-rule bg-paper-2/60 px-3 py-3 text-body"
                    data-testid={`readiness-row-${row.key}`}
                  >
                    <span className="min-w-0 text-ink-2">{row.label}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {row.hint ? (
                        <span className="font-mono text-caption text-ink-3">{row.hint}</span>
                      ) : null}
                      <span
                        className={`rounded-pill px-2.5 py-1 text-caption font-semibold ${
                          row.ready ? "bg-neem text-white" : "bg-dhoop-100 text-ink"
                        }`}
                      >
                        {row.ready ? "ready" : "pending"}
                      </span>
                    </span>
                  </div>
                </StaggerItem>
              ))}
            </StaggerList>
          </Reveal>
        ) : (
          <p className="text-body text-ink-3">Tap Re-check before the finale walk-through.</p>
        )}
      </section>
    </AdminCard>
  );
}