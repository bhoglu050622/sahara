import { placeCall } from "@/lib/server/providers";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** "Start call now": rings the elder's phone when a telephony key is set; the browser simulator runs either way. */
export async function POST() {
  const result = await placeCall(readStore().elder);
  return Response.json(result);
}
