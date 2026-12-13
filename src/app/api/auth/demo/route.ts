import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";
import { flushStore, replaceStore, syncStore } from "@/lib/server/store";
import { buildSeedData } from "@/lib/server/seed";
import { runWithStoreContext, sbxCookieOptions } from "@/lib/server/store-context";
import { readStore } from "@/lib/server/store";
import type { UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

/** One-click sandbox login from the landing page — each tap gets an isolated 24 h clone. */
async function handlePOST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { role?: UserRole };
  if (body.role != null && body.role !== "elder" && body.role !== "family") {
    return Response.json({ error: "Invalid role" }, { status: 400 });
  }
  const role = body.role === "family" ? "family" : "elder";
  const phone = role === "family" ? DEMO_FAMILY_PHONE : DEMO_ELDER_PHONE;
  const sandboxId = randomUUID();

  return runWithStoreContext({ sandboxId }, async () => {
    await syncStore();
    try {
      replaceStore(buildSeedData());
      const user = readStore().users.find((u) => u.phone === phone);
      if (!user) {
        return Response.json({ error: "Demo account missing from seed data" }, { status: 500 });
      }

      const token = createSessionToken(user.id, user.role, user.onboardingComplete);
      const jar = await cookies();
      jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
      jar.set({ ...sbxCookieOptions(), value: sandboxId });

      const redirect =
        role === "elder" ? "/elder/session?start=1" : user.onboardingComplete ? "/family" : "/family";

      return Response.json({
        redirect,
        sandboxId,
        user: { id: user.id, name: user.name, role: user.role },
      });
    } finally {
      await flushStore();
    }
  });
}

export const POST = handlePOST;