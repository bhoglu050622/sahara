import { withStore } from "@/lib/server/store";
import { cookies } from "next/headers";
import { placeCall } from "@/lib/server/providers";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";
import { UI_LOCALE_COOKIE, parseUiLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/** "Start call now": rings the elder's phone when a telephony key is set; the browser simulator runs either way. */
async function handlePOST() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const elder = elderForUser(readStore(), user);
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  const result = await placeCall(elder);
  // The ringing screen shows `detail` as-is, so answer in the UI language.
  const locale = parseUiLocale((await cookies()).get(UI_LOCALE_COOKIE)?.value ?? user.uiLocale);
  return Response.json(locale === "hi" && result.detailHi ? { ...result, detail: result.detailHi } : result);
}

export const POST = withStore(handlePOST);
