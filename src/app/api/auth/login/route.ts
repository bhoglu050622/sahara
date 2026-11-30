import { cookies } from "next/headers";
import { normalizePhone, verifyMockOtp } from "@/lib/auth/otp";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";
import { readStore } from "@/lib/server/store";
import { UI_LOCALE_COOKIE, parseUiLocale } from "@/lib/i18n";
import type { UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string; otp?: string; demo?: boolean };
  if (!body.phone?.trim()) return Response.json({ error: "Phone required" }, { status: 400 });

  const phone = normalizePhone(body.phone);
  const otp = (body.otp ?? "").trim();
  if (!body.demo && !verifyMockOtp(phone, otp)) {
    return Response.json({ error: "Invalid OTP" }, { status: 401 });
  }
  if (body.demo && otp && !verifyMockOtp(phone, otp)) {
    return Response.json({ error: "Invalid OTP" }, { status: 401 });
  }
  if (body.demo && !otp) {
    verifyMockOtp(phone, "123456");
  }

  const user = readStore().users.find((u) => u.phone === phone);
  if (!user) {
    return Response.json({ error: "Account not found. Please sign up first.", code: "not_found" }, { status: 404 });
  }

  const token = createSessionToken(user.id, user.role, user.onboardingComplete);
  const jar = await cookies();
  jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
  const uiLocale = parseUiLocale(user.uiLocale ?? (user.englishUi ? "en" : "hi"));
  jar.set(UI_LOCALE_COOKIE, uiLocale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 400 });

  return Response.json({
    user: { id: user.id, name: user.name, role: user.role as UserRole, onboardingComplete: user.onboardingComplete },
    redirect: user.onboardingComplete ? (user.role === "elder" ? "/elder" : "/family") : "/onboarding",
  });
}