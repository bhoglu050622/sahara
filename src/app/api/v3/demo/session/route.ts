import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE, DEMO_IDS } from "@/lib/auth/constants";
import { DEMO_CLINICIAN_PHONE } from "@/v3/core/seed-v3";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";
import { adminAuthorized } from "@/lib/server/admin";
import { flushStore, readStore, replaceStore, syncStore } from "@/lib/server/store";
import { buildSeedData } from "@/lib/server/seed";
import { runWithStoreContext, sbxCookieOptions } from "@/lib/server/store-context";
import { getSaharaEnv } from "@/lib/env";
import { applyV3Seed } from "@/v3/core/seed-v3";
import { withStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handlePOST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    role?: "family" | "clinician";
    stage?: boolean;
  };
  const role = body.role === "clinician" ? "clinician" : "family";
  const stage = body.stage === true;
  const env = getSaharaEnv();

  if (stage) {
    const stageOk = env.mode === "demo" || (process.env.SAHARA_STAGE_ALLOW === "1" && adminAuthorized(req));
    if (!stageOk) {
      return Response.json({ error: "Stage binding not allowed" }, { status: 403 });
    }
    return runWithStoreContext({}, async () => {
      await syncStore();
      try {
        replaceStore(applyV3Seed(buildSeedData()));
        const phone =
          role === "family" ? DEMO_FAMILY_PHONE : role === "clinician" ? DEMO_CLINICIAN_PHONE : DEMO_ELDER_PHONE;
        const user = readStore().users.find((u) => u.phone === phone);
        if (!user) return Response.json({ error: "Demo user missing" }, { status: 500 });
        const token = createSessionToken(user.id, user.role, user.onboardingComplete);
        const jar = await cookies();
        jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
        jar.delete(sbxCookieOptions().name);
        return Response.json({
          elderId: DEMO_IDS.elder,
          staged: true,
          user: { id: user.id, role: user.role },
        });
      } finally {
        await flushStore();
      }
    });
  }

  const phone =
    role === "family" ? DEMO_FAMILY_PHONE : role === "clinician" ? DEMO_CLINICIAN_PHONE : DEMO_ELDER_PHONE;
  const sandboxId = randomUUID();
  return runWithStoreContext({ sandboxId }, async () => {
    await syncStore();
    try {
      replaceStore(applyV3Seed(buildSeedData()));
      const user = readStore().users.find((u) => u.phone === phone);
      if (!user) return Response.json({ error: "Demo account missing from seed data" }, { status: 500 });
      const token = createSessionToken(user.id, user.role, user.onboardingComplete);
      const jar = await cookies();
      jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
      jar.set({ ...sbxCookieOptions(), value: sandboxId });
      return Response.json({ elderId: user.elderId ?? DEMO_IDS.elder, sandboxId });
    } finally {
      await flushStore();
    }
  });
}

export const POST = withStore(handlePOST);