import { withStore } from "@/lib/server/store";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth/server-user";
import { issueSession } from "@/lib/auth/issue-session";
import { UI_LOCALE_COOKIE, parseUiLocale, type UiLocale } from "@/lib/i18n";
import { updateStore } from "@/lib/server/store";

async function handlePOST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { locale?: string };
  const locale: UiLocale = parseUiLocale(body.locale);
  const jar = await cookies();
  jar.set(UI_LOCALE_COOKIE, locale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 400 });

  const user = await currentUser();
  if (user) {
    await updateStore((data) => {
      const u = data.users.find((x) => x.id === user.id);
      if (u) {
        u.uiLocale = locale;
        u.englishUi = locale === "en";
      }
    });
    await issueSession(user.id);
  }

  return Response.json({ locale });
}

export const POST = withStore(handlePOST);
