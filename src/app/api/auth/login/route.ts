import { withStore } from "@/lib/server/store";
import { cookies } from "next/headers";
import { normalizePhone, verifyMockOtp } from "@/lib/auth/otp";
import { issueSession, rememberedAccounts } from "@/lib/auth/issue-session";
import { hydrateSnapshot } from "@/lib/auth/account-snapshot";
import { readStore, updateStore } from "@/lib/server/store";
import { UI_LOCALE_COOKIE, parseUiLocale } from "@/lib/i18n";
import type { UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

async function handlePOST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string; otp?: string; demo?: boolean; uiLocale?: string };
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

  let user = readStore().users.find((u) => u.phone === phone);
  if (!user) {
    // This instance may never have seen the account; this browser may remember it.
    const remembered = (await rememberedAccounts()).find((a) => a.user?.phone === phone);
    if (remembered && hydrateSnapshot(remembered)) user = readStore().users.find((u) => u.phone === phone);
  }
  if (!user) {
    return Response.json({ error: "Account not found. Please sign up first.", code: "not_found" }, { status: 404 });
  }

  const jar = await cookies();
  // The language picked on this screen wins; otherwise fall back to the account's saved choice.
  const uiLocale = parseUiLocale(body.uiLocale ?? user.uiLocale ?? (user.englishUi ? "en" : "hi"));
  if (body.uiLocale && user.uiLocale !== uiLocale) {
    updateStore((data) => {
      const u = data.users.find((x) => x.id === user.id);
      if (u) {
        u.uiLocale = uiLocale;
        u.englishUi = uiLocale === "en";
      }
    });
  }
  await issueSession(user.id);
  jar.set(UI_LOCALE_COOKIE, uiLocale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 400 });

  return Response.json({
    user: { id: user.id, name: user.name, role: user.role as UserRole, onboardingComplete: user.onboardingComplete },
    redirect: user.onboardingComplete ? (user.role === "elder" ? "/elder" : "/family") : "/onboarding",
  });
}

export const POST = withStore(handlePOST);
