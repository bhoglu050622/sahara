import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { cookies } from "next/headers";
import { issueSession } from "@/lib/auth/issue-session";
import { UI_LOCALE_COOKIE, parseUiLocale, type UiLocale } from "@/lib/i18n";
import { updateStore } from "@/lib/server/store";

async function handlePOST(request: Request, auth: AuthContext) {
  const body = (await request.json().catch(() => ({}))) as { locale?: string };
  const locale: UiLocale = parseUiLocale(body.locale);
  const jar = await cookies();
  jar.set(UI_LOCALE_COOKIE, locale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 400 });

  await updateStore((data) => {
    const u = data.users.find((x) => x.id === auth.user.id);
    if (u) {
      u.uiLocale = locale;
      u.englishUi = locale === "en-IN";
    }
  });
  await issueSession(auth.user.id);

  return Response.json({ locale });
}

export const POST = withAuth(handlePOST, { rateLimit: "none" });