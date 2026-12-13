import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { issueSession } from "@/lib/auth/issue-session";
import { normalizePhone } from "@/lib/auth/otp";
import { canChangeElderPhone, elderForUser, getElder } from "@/lib/server/elders";
import { readStore, updateStore } from "@/lib/server/store";
import { parseElderBody } from "@/lib/validation";
import { getSaharaEnv } from "@/lib/env";
import { randomUUID } from "node:crypto";

export const dynamic = "force-dynamic";

function parseAllowedPhones(): Set<string> {
  const raw = process.env.SAHARA_ALLOWED_PHONES ?? "";
  const out = new Set<string>();
  for (const part of raw.split(/[,;\s]+/)) {
    if (!part.trim()) continue;
    out.add(normalizePhone(part.trim()));
  }
  return out;
}

async function handleGET(_request: Request, auth: AuthContext) {
  const elder = auth.elder;
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  return Response.json({ elder });
}

async function handlePUT(request: Request, auth: AuthContext) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { value, errors } = parseElderBody(body ?? {});
  if (!value) return Response.json({ error: "Please fix the highlighted fields", errors }, { status: 422 });

  const data = readStore();
  const linked = elderForUser(data, auth.user);
  const targetId = auth.user.role === "elder" ? auth.user.elderId : linked?.id;
  if (!targetId) return Response.json({ error: "Profile missing" }, { status: 404 });

  const prior = getElder(data, targetId);
  if (!prior) return Response.json({ error: "Profile missing" }, { status: 404 });

  if (value.phone !== prior.phone && !canChangeElderPhone(data, auth.user, targetId)) {
    return Response.json({ error: "Only the elder or primary family contact can change the call number" }, { status: 403 });
  }
  if (value.phone !== prior.phone && getSaharaEnv().mode === "live") {
    const allowed = parseAllowedPhones();
    if (!allowed.has(value.phone)) {
      return Response.json({ error: "That number is not on the test allow-list for live mode" }, { status: 400 });
    }
  }

  const limitsChanged = JSON.stringify(value.limits ?? null) !== JSON.stringify(prior.limits ?? null);

  const elder = updateStore((store) => {
    const target = getElder(store, targetId);
    if (!target) throw new Error("Profile missing");
  if (limitsChanged) {
      store.events = store.events ?? [];
      store.events.unshift({
        id: randomUUID(),
        kind: "llm",
        label: "Elder limits updated",
        provider: "sahara-profile",
        mode: getSaharaEnv().mode === "live" ? "live" : "mock",
        sessionId: null,
        createdAt: new Date().toISOString(),
        request: {
          method: "PUT",
          url: "/api/elder",
          headers: {},
          contentType: "application/json",
          body: { elderId: targetId, before: prior.limits ?? null, after: value.limits ?? null },
          format: "json",
        },
      });
      if (store.events.length > 200) store.events.length = 200;
    }
    Object.assign(target, value, { updatedAt: new Date().toISOString() });
    return target;
  });
  await issueSession(auth.user.id);
  return Response.json({ elder });
}

export const GET = withAuth(handleGET, { elderScope: true });
export const PUT = withAuth(handlePUT, { role: ["elder", "family"], elderScope: true });