import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startMockUpstash } from "./helpers/mock-upstash";

// Two "browsers" (cookie jars) talking to two "instances" (separate /tmp + memory) that share Redis.
const jars = vi.hoisted(() => ({ current: new Map<string, string>() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jars.current.has(n) ? { name: n, value: jars.current.get(n)! } : undefined),
    set: (a: string | { name: string; value: string }, b?: string) =>
      typeof a === "string" ? jars.current.set(a, b ?? "") : jars.current.set(a.name, a.value),
  }),
}));

const { resetOtpStateForTests } = await import("@/lib/auth/otp");

let mock: Awaited<ReturnType<typeof startMockUpstash>>;
const dirs: string[] = [];
function instance() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-shared-"));
  dirs.push(d);
  process.env.DATA_DIR = d;
  delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  delete (globalThis as { __saharaBase?: unknown }).__saharaBase;
  delete (globalThis as { __saharaDirty?: unknown }).__saharaDirty;
}
const json = (b: object) => ({ method: "POST", body: JSON.stringify(b), headers: { "Content-Type": "application/json" } });

async function otpFor(phone: string): Promise<string> {
  const { POST: sendOtp } = await import("@/app/api/auth/otp/send/route");
  const res = await sendOtp(new Request("http://x/api/auth/otp/send", json({ phone })));
  return ((await res.json()) as { demoCode: string }).demoCode;
}

describe("shared Redis store across serverless instances", () => {
  beforeAll(async () => {
    mock = await startMockUpstash();
    process.env.KV_REST_API_URL = mock.url;
    process.env.KV_REST_API_TOKEN = "test-token";
  });
  afterAll(async () => {
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    await mock.close();
    for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  it("seeds an empty Redis once, then new users, links and alerts are visible from any instance", async () => {
    resetOtpStateForTests();
    mock.strings.clear();
    const { POST: signup } = await import("@/app/api/auth/signup/route");
    const { POST: onboarding } = await import("@/app/api/onboarding/route");
    const { GET: state } = await import("@/app/api/state/route");
    const { POST: login } = await import("@/app/api/auth/login/route");
    const elderJar = new Map<string, string>();
    const famJar = new Map<string, string>();

    instance();
    jars.current = elderJar;
    await signup(
      new Request(
        "http://x/api/auth/signup",
        json({ name: "Kamla Devi", phone: "9822233344", otp: await otpFor("9822233344"), role: "elder" }),
      ),
    );
    expect(mock.hashes.get("sahara:demo:users")?.size).toBeGreaterThan(2); // demo seed + Kamla
    const onb = await (await onboarding(new Request("http://x/api/onboarding", json({ salutation: "Amma ji" })))).json();

    // Family, in another browser, on another instance: the code resolves from Redis.
    instance();
    jars.current = famJar;
    await signup(
      new Request(
        "http://x/api/auth/signup",
        json({ name: "Neha", phone: "9822233355", otp: await otpFor("9822233355"), role: "family" }),
      ),
    );
    const link = await onboarding(new Request("http://x/api/onboarding", json({ inviteCode: onb.inviteCode })));
    expect(link.status).toBe(200);

    // An urgent alert written by a third instance reaches the family's instance.
    instance();
    const { updateStore } = await import("@/lib/server/store");
    const { syncStore, flushStore } = await import("@/lib/server/store");
    await syncStore();
    updateStore((d) => {
      d.alerts.push({ id: "a-test", elderId: onb.elder.id, severity: "urgent", acknowledged: false, createdAt: new Date().toISOString() } as never);
    });
    await flushStore();

    instance();
    jars.current = famJar;
    const s = await (await state(new Request("http://x/api/state", { method: "GET" }))).json();
    expect(s.elder.id).toBe(onb.elder.id);
    expect(s.alerts.some((a: { id: string }) => a.id === "a-test")).toBe(true);

    // A brand-new browser on a brand-new instance can log the elder back in.
    instance();
    jars.current = new Map();
    const res = await login(
      new Request("http://x/api/auth/login", json({ phone: "9822233344", otp: await otpFor("9822233344") })),
    );
    expect(res.status).toBe(200);
  });

  it("concurrent writers only touch their own records", async () => {
    const { syncStore, flushStore, updateStore, readStore } = await import("@/lib/server/store");
    instance();
    await syncStore();
    const a = structuredClone(readStore());
    updateStore((d) => d.messages.push({ id: "m-A", elderId: "x", text: "A", createdAt: "" } as never));
    // Another instance writes in between (simulated straight into Redis).
    const other = mock.hashes.get("sahara:demo:messages")!;
    other.set("m-B", JSON.stringify({ t: Date.now(), r: { id: "m-B", elderId: "x", text: "B", createdAt: "" } }));
    await flushStore();
    instance();
    await syncStore();
    const ids = readStore().messages.map((m) => m.id);
    expect(ids).toContain("m-A");
    expect(ids).toContain("m-B");
    expect(a.messages.length).toBeGreaterThan(0);
  });
});
