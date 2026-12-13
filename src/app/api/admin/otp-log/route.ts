import { listOtpDeliveryLog } from "@/v4/server/otp-delivery-log";
import { requireAdminSession } from "@/v4/server/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const gate = await requireAdminSession(request);
  if (!gate.ok) return gate.response;
  const limit = Number(new URL(request.url).searchParams.get("limit") ?? "80");
  return Response.json(
    { entries: listOtpDeliveryLog(Number.isFinite(limit) ? limit : 80) },
    { headers: { "Cache-Control": "no-store" } },
  );
}