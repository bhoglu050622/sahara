"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LogOut } from "lucide-react";
import {
  API,
  CSRF_HEADER,
  KILL_SWITCH_IDS,
  PROVIDER_IDS,
  type ProviderId,
} from "@/v4/contracts";
import { OpsMetrics } from "@/components/admin/ops-metrics";
import { PageTransition, PressSpring } from "@/components/ui/motion-primitives";
import {
  AdminCard,
  AdminFieldLabel,
  AdminGhostButton,
  AdminInput,
  AdminPrimaryButton,
  AdminSelect,
  AdminShell,
  AdminTextarea,
  DataStack,
  StatusBanner,
  adminFocus,
} from "@/components/pages/admin/admin-ui";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { ReadinessChecklist } from "./readiness-checklist";

const ease = [0.22, 1, 0.36, 1] as const;

const ADMIN_API = {
  customers: "/api/admin/customers",
  otpLog: "/api/admin/otp-log",
  voiceStatus: "/api/admin/voice-status",
} as const;

type AdminTab = "control" | "customers" | "otp" | "voice";

type Settings = {
  mode: "demo" | "live";
  providerModes: Record<ProviderId, "demo" | "live">;
  killSwitches: Record<string, boolean>;
  allowedPhones: string[];
  spendCaps: Record<string, { dailyUnits: number }>;
};

type ProviderRow = {
  id: ProviderId;
  configured: boolean;
  last4: string | null;
  mode: "demo" | "live";
  publicFields?: Record<string, string>;
};

export default function AdminControlPanel() {
  const [authenticated, setAuthenticated] = useState(false);
  const [csrf, setCsrf] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [phones, setPhones] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<AdminTab>("control");
  const [customerCounts, setCustomerCounts] = useState<{
    elders: number;
    users: number;
    programs: number;
  } | null>(null);
  const reduced = useReducedMotion();

  const load = useCallback(async () => {
    const sess = await fetch(API.adminSession).then((r) => r.json());
    setAuthenticated(Boolean(sess.authenticated));
    const cookieCsrf = document.cookie.match(/(?:^|;\s*)sahara_csrf=([^;]+)/)?.[1];
    if (cookieCsrf) setCsrf(decodeURIComponent(cookieCsrf));
    if (!sess.authenticated) return;
    const [s, p] = await Promise.all([
      fetch(API.adminSettings).then((r) => r.json()),
      fetch(API.adminProviders).then((r) => r.json()),
    ]);
    setSettings(s);
    setProviders(p);
    setPhones((s.allowedPhones ?? []).join("\n"));
    const token = cookieCsrf ? decodeURIComponent(cookieCsrf) : csrf;
    if (token) {
      const cRes = await fetch(ADMIN_API.customers, {
        headers: { [CSRF_HEADER]: token },
      });
      if (cRes.ok) {
        const c = (await cRes.json()) as CustomersSnapshot;
        setCustomerCounts({
          elders: c.elders?.length ?? 0,
          users: c.users?.length ?? 0,
          programs: c.programs?.length ?? 0,
        });
      }
    }
  }, [csrf]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(API.adminLogin, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, totp: totp || undefined }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data?.error?.message ?? "Login failed");
      return;
    }
    setCsrf(data.csrfToken);
    setPassword("");
    await load();
  }

  async function apiMutate(url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    headers.set(CSRF_HEADER, csrf);
    headers.set("Content-Type", "application/json");
    const res = await fetch(url, { ...init, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message ?? "Request failed");
    return data;
  }

  if (!authenticated) {
    return (
      <AdminShell>
        <PageTransition>
          <main className="mx-auto flex min-h-screen max-w-lg min-w-0 flex-col justify-center px-4 py-12 pb-[max(3rem,env(safe-area-inset-bottom))]">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ease, duration: 0.36 }}
              className="mx-auto w-full min-w-0"
            >
              <div className="mb-8">
                <SaharaBrandMark href="/" tone="light" />
              </div>
              <p className="text-caption font-semibold uppercase tracking-wide text-ink-3">
                Ops sign-in · Internal use
              </p>
              <h1 className="mt-2 font-display text-h3 font-semibold tracking-tight text-ink sm:text-h2">
                Key &amp; Control Panel
              </h1>
              <p className="mt-3 text-body text-ink-2">
                Provider keys, Test/Live modes, allow-list, and store reset.
              </p>
              <AdminCard className="mt-8">
                <form onSubmit={login} className="space-y-5">
                  <div>
                    <AdminFieldLabel htmlFor="admin-password">Password</AdminFieldLabel>
                    <AdminInput
                      id="admin-password"
                      type="password"
                      value={password}
                      onChange={(ev) => setPassword(ev.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                  <div>
                    <AdminFieldLabel htmlFor="admin-totp">TOTP (if enabled)</AdminFieldLabel>
                    <AdminInput
                      id="admin-totp"
                      value={totp}
                      onChange={(ev) => setTotp(ev.target.value)}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                    />
                  </div>
                  {message ? (
                    <p className="rounded-tile border border-laal/30 bg-laal-50 px-3 py-2 text-body text-laal-dark" role="alert">
                      {message}
                    </p>
                  ) : null}
                  <AdminPrimaryButton type="submit" className="w-full sm:w-auto">
                    Sign in
                  </AdminPrimaryButton>
                </form>
              </AdminCard>
            </motion.div>
          </main>
        </PageTransition>
      </AdminShell>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: "control", label: "Keys & modes" },
    { id: "customers", label: "Customers" },
    { id: "otp", label: "OTP & delivery" },
    { id: "voice", label: "Voice & fallback" },
  ];

  return (
    <AdminShell>
      <PageTransition>
        <main className="mx-auto min-w-0 max-w-[1240px] px-4 py-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-10">
          <header className="flex min-w-0 flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-caption font-semibold uppercase tracking-wide text-ink-3">
                Care operations
              </p>
              <h1 className="mt-1 font-display text-h3 font-semibold tracking-tight text-ink sm:text-h2">
                Key &amp; Control Panel
              </h1>
              <p className="mt-2 max-w-2xl text-body text-ink-2">
                Test/Live modes, spend caps, allow-list, and provider keys (write-only).
              </p>
            </div>
            <AdminGhostButton
              type="button"
              className="gap-2"
              onClick={async () => {
                await apiMutate(API.adminLogout, { method: "POST" });
                setAuthenticated(false);
                setCustomerCounts(null);
              }}
            >
              <LogOut className="size-4" aria-hidden />
              Sign out
            </AdminGhostButton>
          </header>

          <div className="mt-8 min-w-0">
            <OpsMetrics settingsMode={settings?.mode ?? null} customerCounts={customerCounts} />
          </div>

          <nav
            className="mt-8 flex min-w-0 gap-2 overflow-x-auto border-b border-rule pb-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Admin sections"
          >
            {tabs.map(({ id, label }) => {
              const selected = tab === id;
              return (
                <PressSpring
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  id={`tab-${id}`}
                  aria-controls={`panel-${id}`}
                  className={`shrink-0 rounded-pill px-4 py-2.5 text-body font-medium transition-colors ${adminFocus} ${
                    selected
                      ? "bg-terracotta text-white shadow-warm"
                      : "bg-paper-2 text-ink-2 hover:bg-sheet"
                  }`}
                  onClick={() => setTab(id)}
                >
                  {label}
                </PressSpring>
              );
            })}
          </nav>

          {settings ? (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  role="tabpanel"
                  id={`panel-${tab}`}
                  aria-labelledby={`tab-${tab}`}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -4 }}
                  transition={{ ease, duration: 0.24 }}
                  className="min-w-0"
                >
                  {tab === "control" ? (
            <section className="mt-8 space-y-6">
              <ModeBanner
                settings={settings}
                onSave={async (mode: "demo" | "live") => {
                  await apiMutate(API.adminSettings, { method: "PUT", body: JSON.stringify({ mode }) });
                  await load();
                }}
              />

              <AdminCard title="Pauses & kill switches" description="Immediate channel pauses. Does not delete keys.">
                <motion.div
                  className="grid min-w-0 gap-3 sm:grid-cols-2"
                  role="group"
                  aria-label="Kill switches"
                >
                  {KILL_SWITCH_IDS.map((id) => (
                    <label
                      key={id}
                      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-tile border border-rule bg-paper-2/70 px-4 py-3 text-body ${adminFocus}`}
                    >
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-terracotta"
                        checked={settings.killSwitches[id] ?? false}
                        onChange={async (ev) => {
                          await apiMutate(API.adminSettings, {
                            method: "PUT",
                            body: JSON.stringify({ killSwitches: { [id]: ev.target.checked } }),
                          });
                          await load();
                        }}
                      />
                      <span className="font-mono text-caption text-ink">Kill {id}</span>
                    </label>
                  ))}
                </motion.div>
              </AdminCard>

              <AdminCard
                title="Allowed phones"
                description="E.164 format, one number per line."
              >
                <AdminFieldLabel htmlFor="allow-phones">Allow-list</AdminFieldLabel>
                <AdminTextarea
                  id="allow-phones"
                  rows={4}
                  value={phones}
                  onChange={(ev) => setPhones(ev.target.value)}
                />
                <AdminPrimaryButton
                  type="button"
                  className="mt-4"
                  onClick={async () => {
                    const allowedPhones = phones.split("\n").map((l) => l.trim()).filter(Boolean);
                    await apiMutate(API.adminSettings, {
                      method: "PUT",
                      body: JSON.stringify({ allowedPhones }),
                    });
                    await load();
                  }}
                >
                  Save allow-list
                </AdminPrimaryButton>
              </AdminCard>

              <ProviderGrid
                providers={providers}
                settings={settings}
                onTest={async (id) => {
                  const r = (await apiMutate(API.adminProviderTest, {
                    method: "POST",
                    body: JSON.stringify({ id }),
                  })) as { message: string; latencyMs: number };
                  setMessage(`${id}: ${r.message} (${r.latencyMs} ms)`);
                }}
                onRefresh={load}
                apiMutate={apiMutate}
              />

              <motion.div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                <ReadinessChecklist />
                <AdminCard className="h-fit shrink-0 lg:max-w-xs" title="Store reset">
                  <p className="text-body text-ink-3">
                    Clears in-memory test state. Does not rotate vault keys.
                  </p>
                  <PressSpring
                    type="button"
                    className={`mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-btn border border-laal/40 bg-laal-50 px-4 py-2.5 text-body font-semibold text-laal-dark transition-colors hover:bg-laal-50/80 ${adminFocus}`}
                    onClick={async () => {
                      await apiMutate(API.adminReset, { method: "POST", body: "{}" });
                      setMessage("Test state reset.");
                    }}
                  >
                    Reset test state
                  </PressSpring>
                </AdminCard>
              </motion.div>
            </section>
          ) : null}

          {tab === "customers" ? (
            <CustomersPanel csrf={csrf} apiMutate={apiMutate} onMessage={setMessage} />
          ) : null}
          {tab === "otp" ? <OtpLogPanel /> : null}
          {tab === "voice" ? <VoiceStatusPanel /> : null}

                  <StatusBanner message={message} tone="neutral" />
                </motion.div>
              </AnimatePresence>
            </>
          ) : (
            <p className="mt-8 text-body text-ink-3" role="status">
              Loading settings…
            </p>
          )}
        </main>
      </PageTransition>
    </AdminShell>
  );
}

type CustomersSnapshot = {
  elders: { id: string; name: string; phone: string; language: string; isDemo: boolean }[];
  users: { id: string; name: string; phone: string; role: string; onboardingComplete: boolean }[];
  familyLinks: { id: string; familyUserId: string; elderId: string }[];
  clinicians: { id: string; name: string; role: string; clinic?: string }[];
  programs: { id: string; elderId: string; clinicianId: string; status: string }[];
};

function CustomersPanel({
  csrf,
  apiMutate,
  onMessage,
}: {
  csrf: string;
  apiMutate: (url: string, init?: RequestInit) => Promise<unknown>;
  onMessage: (m: string) => void;
}) {
  const [data, setData] = useState<CustomersSnapshot | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editLang, setEditLang] = useState("hindi");

  const refresh = useCallback(async () => {
    const res = await fetch(ADMIN_API.customers, { headers: { "x-sahara-csrf": csrf } });
    if (res.ok) setData((await res.json()) as CustomersSnapshot);
  }, [csrf]);

  useEffect(() => {
    const t = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(t);
  }, [refresh]);

  return (
    <section className="mt-8 min-w-0 space-y-6">
      <AdminCard
        title="Real customer cast"
        description="Provision Rohit, Papa ji, and Dr. Neha Mehta into the local store."
        actions={
          <AdminPrimaryButton
            type="button"
            onClick={async () => {
              const r = (await apiMutate(ADMIN_API.customers, { method: "POST", body: "{}" })) as {
                created: string[];
                updated: string[];
              };
              onMessage(
                `Provisioned Rohit, Papa ji, Dr. Neha Mehta (${r.created.length} new, ${r.updated.length} updated).`,
              );
              await refresh();
            }}
          >
            Provision real customer
          </AdminPrimaryButton>
        }
      >
        {data ? (
          <p className="font-mono text-caption text-ink-3">
            {data.users.length} users · {data.elders.length} elders · {data.programs.length} programs
          </p>
        ) : (
          <p className="text-body text-ink-3" role="status">
            Loading store snapshot…
          </p>
        )}
      </AdminCard>
      {data ? (
        <>
          <DataStack
            title="Users"
            headers={["Name", "Role", "Phone", "Onboarded"]}
            rows={data.users.map((u) => [u.name, u.role, u.phone, u.onboardingComplete ? "yes" : "no"])}
          />
          <DataStack
            title="Elders"
            headers={["Name", "Phone", "Language", "Demo?"]}
            rows={data.elders.map((e) => [e.name, e.phone, e.language, e.isDemo ? "yes" : "no"])}
          />
          <AdminCard title="Edit elder (basic)">
            <AdminFieldLabel htmlFor="elder-select">Elder</AdminFieldLabel>
            <AdminSelect
              id="elder-select"
              className="max-w-md"
              value={editId ?? ""}
              onChange={(ev) => {
                const id = ev.target.value || null;
                setEditId(id);
                const elder = data.elders.find((e) => e.id === id);
                if (elder) {
                  setEditName(elder.name);
                  setEditPhone(elder.phone);
                  setEditLang(elder.language);
                }
              }}
            >
              <option value="">Select elder…</option>
              {data.elders.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.phone})
                </option>
              ))}
            </AdminSelect>
            {editId ? (
              <form
                className="mt-4 grid max-w-md gap-3"
                onSubmit={async (ev) => {
                  ev.preventDefault();
                  await apiMutate(ADMIN_API.customers, {
                    method: "PATCH",
                    body: JSON.stringify({
                      elderId: editId,
                      name: editName,
                      phone: editPhone,
                      language: editLang,
                    }),
                  });
                  onMessage("Elder updated.");
                  await refresh();
                }}
              >
                <AdminInput value={editName} onChange={(e) => setEditName(e.target.value)} aria-label="Elder name" />
                <AdminInput value={editPhone} onChange={(e) => setEditPhone(e.target.value)} aria-label="Elder phone" />
                <AdminSelect value={editLang} onChange={(e) => setEditLang(e.target.value)} aria-label="Elder language">
                  <option value="hindi">hindi</option>
                  <option value="hinglish">hinglish</option>
                  <option value="english">english</option>
                  <option value="punjabi_hindi">punjabi_hindi</option>
                </AdminSelect>
                <AdminPrimaryButton type="submit">Save elder</AdminPrimaryButton>
              </form>
            ) : null}
          </AdminCard>
          <DataStack
            title="Family links"
            headers={["Family user", "Elder"]}
            rows={data.familyLinks.map((l) => [l.familyUserId, l.elderId])}
          />
          <DataStack
            title="Clinicians"
            headers={["Name", "Role", "Clinic"]}
            rows={data.clinicians.map((c) => [c.name, c.role, c.clinic ?? "—"])}
          />
          <DataStack
            title="Programs"
            headers={["Program", "Elder", "Clinician", "Status"]}
            rows={data.programs.map((p) => [p.id, p.elderId, p.clinicianId, p.status])}
          />
        </>
      ) : null}
    </section>
  );
}

function OtpLogPanel() {
  const [entries, setEntries] = useState<
    { at: string; phoneMasked: string; channel: string; status: string; errorCode?: string; errorMessage?: string }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    void fetch(ADMIN_API.otpLog)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) setEntries((j as { entries: typeof entries }).entries ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = entries.map((e) => [
    e.at,
    e.phoneMasked,
    e.channel,
    e.status,
    e.errorCode ? `${e.errorCode}: ${e.errorMessage ?? ""}` : "—",
  ]);

  return (
    <section className="mt-8 min-w-0">
      <AdminCard
        title="OTP & delivery log"
        description="Recent delivery attempts. Verification codes are never logged."
      >
        {rows.length ? (
          <DataStack
            title="Attempts"
            headers={["Time", "Phone", "Channel", "Status", "Error"]}
            rows={rows}
          />
        ) : (
          <p className="text-body text-ink-3" role="status">
            No OTP deliveries logged yet.
          </p>
        )}
      </AdminCard>
    </section>
  );
}

function VoiceStatusPanel() {
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch(ADMIN_API.voiceStatus)
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) setStatus(j as Record<string, unknown>);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!status) {
    return (
      <p className="mt-8 text-body text-ink-3" role="status">
        Loading voice / fallback status…
      </p>
    );
  }

  const sarvam = status.sarvam as { configured: boolean; source: string };
  const azure = status.azureSpeech as { configured: boolean };
  const twilioVoice = status.twilioVoiceFallback as { configured: boolean };
  const twilioWa = status.twilioWhatsAppSandbox as { configured: boolean; fromHint: string };
  const telephony = status.telephony as { provider: string; configured: boolean };
  const whatsapp = status.whatsapp as { effectiveMode: string; provider: string; killSwitch: boolean };

  const lines: { label: string; ok: boolean; detail: string }[] = [
    {
      label: "Sarvam TTS/STT",
      ok: sarvam.configured,
      detail: sarvam.configured ? `ready (${sarvam.source})` : "missing",
    },
    { label: "Azure Speech", ok: azure.configured, detail: azure.configured ? "configured" : "not configured" },
    {
      label: "Twilio voice fallback (TWILIO_CALL_FROM)",
      ok: twilioVoice.configured,
      detail: twilioVoice.configured ? "configured" : "missing",
    },
    {
      label: "Twilio WhatsApp sandbox",
      ok: twilioWa.configured,
      detail: twilioWa.configured ? `configured (${twilioWa.fromHint})` : "missing",
    },
    {
      label: "Telephony provider",
      ok: telephony.configured,
      detail: `${telephony.provider} (${telephony.configured ? "live path" : "mock"})`,
    },
    {
      label: "WhatsApp effective mode",
      ok: !whatsapp.killSwitch,
      detail: `${whatsapp.effectiveMode} via ${whatsapp.provider}${whatsapp.killSwitch ? " · kill switch ON" : ""}`,
    },
  ];

  return (
    <section className="mt-8 min-w-0">
      <AdminCard title="Voice & fallback" description="Read-only readiness (no secrets).">
        <ul className="min-w-0 space-y-2">
          {lines.map((line) => (
            <li
              key={line.label}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-tile border border-rule bg-paper-2/60 px-3 py-3 text-body"
            >
              <span className="min-w-0 text-ink-2">{line.label}</span>
              <span className="flex shrink-0 items-center gap-2 font-mono text-caption text-ink-3">
                {line.detail}
                <span
                  className={`rounded-pill px-2 py-0.5 text-caption font-semibold ${
                    line.ok ? "bg-neem text-white" : "bg-dhoop-100 text-ink"
                  }`}
                >
                  {line.ok ? "ok" : "check"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </AdminCard>
    </section>
  );
}

function ModeBanner({
  settings,
  onSave,
}: {
  settings: Settings;
  onSave: (mode: "demo" | "live") => Promise<void>;
}) {
  const modes: { id: "demo" | "live"; label: string; hint: string }[] = [
    { id: "demo", label: "Test mode", hint: "Stub providers, safe local rehearsal" },
    { id: "live", label: "Live mode", hint: "Real carriers and spend — stage only when ready" },
  ];
  return (
    <AdminCard title="Global runtime" description="Applies across telephony, WhatsApp, and voice paths.">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap" role="group" aria-label="Global mode">
        {modes.map(({ id, label, hint }) => {
          const active = settings.mode === id;
          return (
            <PressSpring
              key={id}
              type="button"
              aria-pressed={active}
              className={`min-h-11 min-w-0 flex-1 rounded-tile border px-4 py-3 text-left transition-colors sm:max-w-xs ${adminFocus} ${
                active
                  ? "border-terracotta bg-terracotta-50 shadow-warm"
                  : "border-rule bg-paper-2 hover:bg-sheet"
              }`}
              onClick={() => void onSave(id)}
            >
              <span className="block font-display text-body font-semibold text-ink">{label}</span>
              <span className="mt-1 block text-caption text-ink-3">{hint}</span>
            </PressSpring>
          );
        })}
      </div>
    </AdminCard>
  );
}

function ProviderGrid({
  providers,
  settings,
  onTest,
  onRefresh,
  apiMutate,
}: {
  providers: ProviderRow[];
  settings: Settings;
  onTest: (id: ProviderId) => Promise<void>;
  onRefresh: () => Promise<void>;
  apiMutate: (url: string, init?: RequestInit) => Promise<unknown>;
}) {
  return (
    <AdminCard title="Provider health" description="Per-provider mode and vault keys (write-only).">
      <ul className="space-y-4 md:hidden">
        {PROVIDER_IDS.map((id) => {
          const row = providers.find((p) => p.id === id);
          return (
            <li key={id} className="min-w-0 rounded-tile border border-rule bg-sheet p-4 shadow-warm">
              <ProviderRowCells
                id={id}
                row={row}
                settings={settings}
                onTest={onTest}
                onRefresh={onRefresh}
                apiMutate={apiMutate}
                layout="card"
              />
            </li>
          );
        })}
      </ul>
      <div className="hidden min-w-0 md:block">
        <table className="w-full min-w-0 table-fixed text-left text-body">
          <thead>
            <tr className="border-b border-rule">
              <th className="py-3 text-caption font-semibold text-ink-3">Provider</th>
              <th className="py-3 text-caption font-semibold text-ink-3">Configured</th>
              <th className="py-3 text-caption font-semibold text-ink-3">last4</th>
              <th className="py-3 text-caption font-semibold text-ink-3">Mode</th>
              <th className="py-3 text-caption font-semibold text-ink-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {PROVIDER_IDS.map((id) => {
              const row = providers.find((p) => p.id === id);
              return (
                <tr key={id} className="border-b border-rule/60 align-top">
                  <ProviderRowCells
                    id={id}
                    row={row}
                    settings={settings}
                    onTest={onTest}
                    onRefresh={onRefresh}
                    apiMutate={apiMutate}
                    layout="table"
                  />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}

function ProviderRowCells({
  id,
  row,
  settings,
  onTest,
  onRefresh,
  apiMutate,
  layout,
}: {
  id: ProviderId;
  row: ProviderRow | undefined;
  settings: Settings;
  onTest: (id: ProviderId) => Promise<void>;
  onRefresh: () => Promise<void>;
  apiMutate: (url: string, init?: RequestInit) => Promise<unknown>;
  layout: "card" | "table";
}) {
  const modeSelect = (
    <AdminSelect
      className="max-w-[8rem]"
      value={settings.providerModes[id]}
      aria-label={`Mode for ${id}`}
      onChange={async (ev) => {
        await apiMutate(API.adminSettings, {
          method: "PUT",
          body: JSON.stringify({
            providerModes: { [id]: ev.target.value },
          }),
        });
        await onRefresh();
      }}
    >
      <option value="demo">test</option>
      <option value="live">live</option>
    </AdminSelect>
  );

  const actions = (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <AdminGhostButton type="button" className="min-h-11 px-3 text-caption" onClick={() => void onTest(id)}>
        Test
      </AdminGhostButton>
      <ProviderKeyButton id={id} apiMutate={apiMutate} onRefresh={onRefresh} publicFields={row?.publicFields} />
    </div>
  );

  const publicFields = row?.publicFields ? (
    <dl className="mt-2 text-caption text-ink-3" data-testid={"public-fields-" + id}>
      {Object.entries(row.publicFields).map(([k, v]) => (
        <div key={k} className="break-all">
          <dt className="inline font-mono">{k}: </dt>
          <dd className="inline">{v || "\u2014"}</dd>
        </div>
      ))}
    </dl>
  ) : null;

  if (layout === "card") {
    return (
      <>
        <p className="font-mono text-body font-semibold text-ink">{id}</p>
        <dl className="mt-2 space-y-1 font-mono text-caption text-ink-2">
          <div className="flex justify-between gap-2">
            <dt>Configured</dt>
            <dd>{row?.configured ? "yes" : "no"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>last4</dt>
            <dd>{row?.last4 ?? "—"}</dd>
          </div>
        </dl>
        <div className="mt-3">{modeSelect}</div>
        <div className="mt-3">{actions}</div>
        {publicFields}
      </>
    );
  }

  return (
    <>
      <td className="py-3 font-mono text-caption">{id}</td>
      <td className="py-3 font-mono text-caption">{row?.configured ? "yes" : "no"}</td>
      <td className="py-3 font-mono text-caption">{row?.last4 ?? "—"}</td>
      <td className="py-3">{modeSelect}</td>
      <td className="py-3">
        {actions}
        {publicFields}
      </td>
    </>
  );
}

function ProviderKeyButton({
  id,
  apiMutate,
  onRefresh,
  publicFields,
}: {
  id: ProviderId;
  apiMutate: (url: string, init?: RequestInit) => Promise<unknown>;
  onRefresh: () => Promise<void>;
  publicFields?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [waKind, setWaKind] = useState<"twilio" | "meta">("twilio");
  const keep = (k: string) => (waKind === "twilio" && publicFields?.provider === "twilio" ? publicFields[k] ?? "" : "");
  return (
    <div className="min-w-0">
      <AdminGhostButton type="button" className="min-h-11 px-3 text-caption" onClick={() => setOpen((v) => !v)}>
        Set key
      </AdminGhostButton>
      {open ? (
        <div className="mt-2 min-w-0 space-y-2 rounded-tile border border-rule bg-paper-2/80 p-3">
          {id === "muse" ? (
            <>
              <AdminInput placeholder="apiKey" className="mt-0" onChange={(e) => setFields({ ...fields, apiKey: e.target.value })} />
              <AdminInput placeholder="agentId" className="mt-0" onChange={(e) => setFields({ ...fields, agentId: e.target.value })} />
              <AdminInput placeholder="https endpoint" className="mt-0" onChange={(e) => setFields({ ...fields, endpoint: e.target.value })} />
            </>
          ) : id === "vobiz" ? (
            <>
              <AdminInput placeholder="Auth ID (MA_…)" className="mt-0" onChange={(e) => setFields({ ...fields, authId: e.target.value })} />
              <AdminInput placeholder="Auth Token" type="password" className="mt-0" onChange={(e) => setFields({ ...fields, authToken: e.target.value })} />
              <AdminInput placeholder="From number (+91…)" className="mt-0" onChange={(e) => setFields({ ...fields, fromNumber: e.target.value })} />
            </>
          ) : id === "whatsapp" ? (
            <>
              <AdminSelect
                aria-label="WhatsApp provider"
                value={waKind}
                onChange={(e) => {
                  setWaKind(e.target.value as "twilio" | "meta");
                  setFields({});
                }}
              >
                <option value="twilio">Twilio WhatsApp (Sandbox)</option>
                <option value="meta">Meta Cloud API</option>
              </AdminSelect>
              {waKind === "twilio" ? (
                <>
                  <AdminInput
                    placeholder={"Account SID (AC\u2026)" + (keep("accountSid") ? " \u2014 saved " + keep("accountSid") : "")}
                    autoComplete="off"
                    className="mt-0"
                    onChange={(e) => setFields({ ...fields, accountSid: e.target.value })}
                  />
                  <AdminInput
                    placeholder={"Auth Token" + (keep("authToken") ? " \u2014 saved " + keep("authToken") : "")}
                    type="password"
                    autoComplete="new-password"
                    className="mt-0"
                    onChange={(e) => setFields({ ...fields, authToken: e.target.value })}
                  />
                  <AdminInput
                    placeholder="From (whatsapp:+14155238886)"
                    defaultValue={keep("fromNumber") || "whatsapp:+14155238886"}
                    className="mt-0"
                    onChange={(e) => setFields({ ...fields, fromNumber: e.target.value })}
                  />
                  <AdminInput
                    placeholder="Default recipient (+91\u2026, optional)"
                    defaultValue={keep("defaultRecipient")}
                    className="mt-0"
                    onChange={(e) => setFields({ ...fields, defaultRecipient: e.target.value })}
                  />
                </>
              ) : (
                <>
                  <AdminInput placeholder="token" type="password" className="mt-0" onChange={(e) => setFields({ ...fields, token: e.target.value })} />
                  <AdminInput placeholder="phoneNumberId" className="mt-0" onChange={(e) => setFields({ ...fields, phoneNumberId: e.target.value })} />
                </>
              )}
            </>
          ) : (
            <AdminInput placeholder="apiKey" className="mt-0" onChange={(e) => setFields({ ...fields, apiKey: e.target.value })} />
          )}
          <AdminPrimaryButton
            type="button"
            className="mt-1 w-full text-caption sm:w-auto"
            onClick={async () => {
              const merged: Record<string, string> =
                id === "whatsapp" && waKind === "twilio"
                  ? { fromNumber: keep("fromNumber") || "whatsapp:+14155238886", defaultRecipient: keep("defaultRecipient"), ...fields }
                  : fields;
              const payload = Object.fromEntries(Object.entries(merged).filter(([, v]) => v !== ""));
              await apiMutate(API.adminProviders, {
                method: "PUT",
                body: JSON.stringify({ id, fields: payload }),
              });
              setOpen(false);
              await onRefresh();
            }}
          >
            Encrypt &amp; save
          </AdminPrimaryButton>
        </div>
      ) : null}
    </div>
  );
}