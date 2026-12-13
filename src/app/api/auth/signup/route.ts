import { withStore } from "@/lib/server/store";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { normalizePhone, verifyOtp } from "@/lib/auth/otp";
import { issueSession } from "@/lib/auth/issue-session";
import { readStore, updateStore } from "@/lib/server/store";
import { UI_LOCALE_COOKIE, parseUiLocale } from "@/lib/i18n";
import type { UserRole, UiLocale } from "@/lib/types";

export const dynamic = "force-dynamic";

async function handlePOST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    phone?: string;
    otp?: string;
    role?: UserRole;
    uiLocale?: UiLocale;
  };
  if (!body.name?.trim() || !body.phone?.trim() || !body.role) {
    return Response.json({ error: "Name, phone, and role required" }, { status: 400 });
  }
  if (body.role !== "elder" && body.role !== "family") {
    return Response.json({ error: "Invalid role" }, { status: 400 });
  }
  const verified = await verifyOtp(body.phone, body.otp ?? "");
  if (!verified.ok) {
    return Response.json({ error: verified.error }, { status: verified.status });
  }

  const phone = normalizePhone(body.phone);
  const existing = readStore().users.find((u) => u.phone === phone);
  if (existing) return Response.json({ error: "Phone already registered. Log in instead.", code: "exists" }, { status: 409 });

  const user = updateStore((data) => {
    const u = {
      id: randomUUID(),
      name: body.name!.trim(),
      phone,
      role: body.role!,
      onboardingComplete: false,
      uiLocale: parseUiLocale(body.uiLocale),
      createdAt: new Date().toISOString(),
    };
    data.users.push(u);
    return u;
  });

  await issueSession(user.id);
  const jar = await cookies();
  jar.set(UI_LOCALE_COOKIE, user.uiLocale ?? "hi", { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 400 });

  return Response.json({ user: { id: user.id, role: user.role }, redirect: "/onboarding" });
}

export const POST = withStore(handlePOST);
