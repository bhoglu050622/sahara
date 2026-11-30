import { withStore } from "@/lib/server/store";
import { cookies } from "next/headers";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";
import { readStore } from "@/lib/server/store";
import type { UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

/** One-click sandbox login for evaluators (landing page). */
async function handlePOST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { role?: UserRole };
  const role = body.role === "family" ? "family" : "elder";
  const phone = role === "family" ? DEMO_FAMILY_PHONE : DEMO_ELDER_PHONE;
  const user = readStore().users.find((u) => u.phone === phone);
  if (!user) {
    return Response.json({ error: "Demo account missing from seed data" }, { status: 500 });
  }

  const token = createSessionToken(user.id, user.role, user.onboardingComplete);
  const jar = await cookies();
  jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });

  const redirect =
    role === "elder" ? "/elder/session?start=1" : user.onboardingComplete ? "/family" : "/family";

  return Response.json({
    redirect,
    user: { id: user.id, name: user.name, role: user.role },
  });
}

export const POST = withStore(handlePOST);
