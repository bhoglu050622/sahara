import { placeCall } from "@/lib/server/providers";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** "Start call now": rings the elder's phone when a telephony key is set; the browser simulator runs either way. */
export async function POST() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const elder = elderForUser(readStore(), user);
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  const result = await placeCall(elder);
  return Response.json(result);
}
