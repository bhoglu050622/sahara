import type { Carrier } from "@/v3/contracts";
import { resolveCarrier } from "@/v3/telephony/adapters";

export type RequestedCarrier =
  | "auto" | "exotel_ivr" | "vobiz_stream" | "exotel_stream" | "browser" | "fake" | undefined;

function resolvedCarrierForGate(carrier?: RequestedCarrier): Carrier {
  const preferred =
    carrier === undefined || carrier === "auto" ? undefined : (carrier as Carrier);
  return resolveCarrier(preferred);
}

/** Live telephony (outbound dial) requires an admin session; simulated carriers do not. */
export function carrierNeedsAdminSession(carrier?: RequestedCarrier): boolean {
  if (carrier === "fake" || carrier === "browser") return false;
  const resolved = resolvedCarrierForGate(carrier);
  return resolved !== "fake" && resolved !== "browser";
}
