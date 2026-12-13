import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/auth/session";
import { DEMO_IDS, SESSION_COOKIE } from "@/lib/auth/constants";
import { buildSeedData } from "@/lib/server/seed";
import { readStore, updateStore } from "@/lib/server/store";
import { resetRateLimitsForTests } from "@/lib/server/ratelimit";
import { resetSaharaEnvCache } from "@/lib/env";

const jar = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (a: string | { name: string; value: string }, b?: string) => {
      if (typeof a === "string") jar.set(a, b ?? "");
      else jar.set(a.name, a.value);
    },
  }),
}));

function setSession(userId: string, role: "elder" | "family", onboardingComplete = true) {
  jar.set(SESSION_COOKIE, createSessionToken(userId, role, onboardingComplete));
}

function forgedToken(userId: string, role: "elder" | "family") {
  const real = createSessionToken(userId, role, true);
  return `${real.slice(0, -1)}X`;
}

function discoverRoutes(): { apiPath: string; methods: string[] }[] {
  const root = path.join(process.cwd(), "src/app/api");
  const out: { apiPath: string; methods: string[] }[] = [];
  const walk = (dir: string, parts: string[]) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name.startsWith(".")) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full, [...parts, ent.name]);
        continue;
      }
      if (ent.name !== "route.ts") continue;
      const src = fs.readFileSync(full, "utf8");
      const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"].filter((m) =>
        new RegExp(`export const ${m}\\b`).test(src),
      );
      const apiPath = `/api/${parts.join("/")}`.replace(/\/\[\w+\]/g, "/:id");
      out.push({ apiPath, methods });
    }
  };
  walk(root, []);
  return out;
}

const PUBLIC_PREFIXES = [
  "/api/auth",
  "/api/health",
  "/api/tts",
  "/api/webhooks",
  "/api/v3/health",
  "/api/v3/telephony",
  "/api/v3/demo/session",
];

function isPublicRoute(apiPath: string) {
  return PUBLIC_PREFIXES.some((p) => apiPath === p || apiPath.startsWith(`${p}/`));
}

function routeFilePath(apiPath: string): string {
  const segments = apiPath.replace(/^\/api\//, "").split("/").filter(Boolean);
  const apiRoot = path.join(process.cwd(), "src/app/api");
  const mapped: string[] = [];
  let dir = apiRoot;
  for (const seg of segments) {
    if (seg === ":id") {
      const bracket = fs.readdirSync(dir, { withFileTypes: true }).find((e) => e.isDirectory() && /^\[.+\]$/.test(e.name));
      mapped.push(bracket?.name ?? "[id]");
      dir = path.join(dir, mapped.at(-1)!);
      continue;
    }
    mapped.push(seg);
    dir = path.join(dir, seg);
  }
  return path.join(apiRoot, ...mapped, "route.ts");
}

async function importHandlers(apiPath: string) {
  const file = routeFilePath(apiPath);
  const href = `${path.sep}${path.relative(process.cwd(), file).split(path.sep).join("/")}`;
  return import(href) as Promise<Record<string, (req: Request, ctx?: unknown) => Promise<Response>>>;
}

function jsonReq(url: string, method: string, body?: object, headers?: Record<string, string>) {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json", ...(headers ?? {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe("authz contract", () => {
  const tmp = path.join(os.tmpdir(), `sahara-authz-${process.pid}`);
  const prevDir = process.env.DATA_DIR;
  const prevMode = process.env.SAHARA_MODE;
  const prevAdmin = process.env.SAHARA_ADMIN_TOKEN;

  beforeEach(() => {
    jar.clear();
    resetRateLimitsForTests();
    resetSaharaEnvCache();
    process.env.SAHARA_MODE = "demo";
    process.env.SAHARA_ADMIN_TOKEN = "test-admin-token";
    process.env.DATA_DIR = tmp;
    fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(path.join(tmp, "sahara.json"), JSON.stringify(buildSeedData()));
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
    updateStore((data) => {
      data.users.push({
        id: "u-other-family",
        name: "Stranger",
        phone: "+919811199999",
        role: "family",
        onboardingComplete: true,
        createdAt: new Date().toISOString(),
      });
    });
  });

  afterEach(() => {
    if (prevDir === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevDir;
    if (prevMode === undefined) delete process.env.SAHARA_MODE;
    else process.env.SAHARA_MODE = prevMode;
    if (prevAdmin === undefined) delete process.env.SAHARA_ADMIN_TOKEN;
    else process.env.SAHARA_ADMIN_TOKEN = prevAdmin;
    fs.rmSync(tmp, { recursive: true, force: true });
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  const routes = discoverRoutes();

  it("covers every API route file", () => {
    expect(routes.length).toBeGreaterThanOrEqual(20);
  });

  for (const route of routes) {
    if (isPublicRoute(route.apiPath)) continue;

    for (const method of route.methods) {
      it(`${method} ${route.apiPath} rejects missing and forged sessions`, async () => {
        const handlers = await importHandlers(route.apiPath);
        const handler = handlers[method];
        expect(handler).toBeDefined();

        const alertId = readStore().alerts[0]?.id ?? "missing";
        const url = route.apiPath.includes(":id")
          ? route.apiPath.replace(":id", alertId)
          : route.apiPath;
        const ctx = route.apiPath.includes(":id")
          ? { params: Promise.resolve({ id: route.apiPath.endsWith("/ack") ? alertId : url.split("/").pop()! }) }
          : undefined;

        jar.clear();
        const noCookie = await handler(jsonReq(`http://x${url}`, method, method === "GET" ? undefined : {}), ctx);
        expect(noCookie.status).toBeGreaterThanOrEqual(401);
        expect(noCookie.status).toBeLessThan(500);

        jar.set(SESSION_COOKIE, forgedToken(DEMO_IDS.familyUser, "family"));
        const forged = await handler(jsonReq(`http://x${url}`, method, method === "GET" ? undefined : {}), ctx);
        expect(forged.status).not.toBe(200);
        expect(forged.status).not.toBe(201);
      });
    }
  }

  it("lets the linked demo family read sessions but not a stranger", async () => {
    const { GET } = await import("@/app/api/sessions/route");
    setSession(DEMO_IDS.familyUser, "family");
    const ok = await GET(jsonReq("http://x/api/sessions", "GET"));
    expect(ok.status).toBe(200);

    setSession("u-other-family", "family");
    const denied = await GET(jsonReq("http://x/api/sessions", "GET"));
    expect(denied.status).toBe(404);
  });

  it("demo reset is session-only for demo users and 404 in live mode", async () => {
    const { POST } = await import("@/app/api/demo/reset/route");

    setSession("u-other-family", "family");
    const stranger = await POST(jsonReq("http://x/api/demo/reset", "POST"));
    expect(stranger.status).toBe(403);

    setSession(DEMO_IDS.familyUser, "family");
    const ok = await POST(jsonReq("http://x/api/demo/reset", "POST"));
    expect(ok.status).toBe(200);

    process.env.SAHARA_MODE = "live";
    resetSaharaEnvCache();
    setSession(DEMO_IDS.familyUser, "family");
    const live = await POST(jsonReq("http://x/api/demo/reset", "POST"));
    expect(live.status).toBe(404);
  });

  it("requires admin token for reset and returns 404 in live mode", async () => {
    const { POST } = await import("@/app/api/reset/route");
    const bare = await POST(jsonReq("http://x/api/reset", "POST"));
    expect(bare.status).toBe(401);

    const authed = await POST(
      jsonReq("http://x/api/reset", "POST", {}, { "x-sahara-admin-token": "test-admin-token" }),
    );
    expect(authed.status).toBe(200);

    process.env.SAHARA_MODE = "live";
    resetSaharaEnvCache();
    const live = await POST(
      jsonReq("http://x/api/reset", "POST", {}, { "x-sahara-admin-token": "test-admin-token" }),
    );
    expect(live.status).toBe(404);
  });
});