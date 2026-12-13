/**
 * WP-08 / WP-13: polls the web app for due escalation ladder steps.
 * Run from the voice-gateway host with SAHARA_WEB_URL + SAHARA_ADMIN_TOKEN set.
 */

const TICK_MS = 15_000;

function webBase(): string {
  return (process.env.SAHARA_WEB_URL ?? "http://127.0.0.1:44320").replace(/\/$/, "");
}

function adminHeaders(): HeadersInit {
  const token = process.env.SAHARA_ADMIN_TOKEN?.trim();
  if (!token) throw new Error("SAHARA_ADMIN_TOKEN is required for escalation-worker");
  return { "x-sahara-admin-token": token };
}

export async function tickEscalationOnce(): Promise<void> {
  const res = await fetch(`${webBase()}/api/internal/alerts`, {
    method: "PATCH",
    headers: adminHeaders(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Escalation tick failed ${res.status}: ${text.slice(0, 200)}`);
  }
}

export function startEscalationWorker(): void {
  const run = () => {
    void tickEscalationOnce().catch((err) => {
      console.warn("[sahara-gateway] escalation tick:", (err as Error).message);
    });
  };
  run();
  setInterval(run, TICK_MS);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startEscalationWorker();
}