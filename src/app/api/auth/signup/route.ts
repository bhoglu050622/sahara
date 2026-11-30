import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { normalizePhone, verifyMockOtp } from "@/lib/auth/otp";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";
import { readStore, updateStore } from "@/lib/server/store";
import { UI_LOCALE_COOKIE, parseUiLocale } from "@/lib/i18n";
import type { UserRole, UiLocale } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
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
  if (!verifyMockOtp(body.phone, body.otp ?? "")) {
    return Response.json({ error: "Invalid OTP" }, { status: 401 });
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

  const token = createSessionToken(user.id, user.role, user.onboardingComplete);
  const jar = await cookies();
  jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
  jar.set(UI_LOCALE_COOKIE, user.uiLocale ?? "hi", { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 400 });

  return Response.json({ user: { id: user.id, role: user.role }, redirect: "/onboarding" });
}