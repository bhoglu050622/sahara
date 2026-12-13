/** Maps gateway carrier to legacy SessionRecord.source (P0-5). */
export function sessionSourceForCarrier(carrier: string): "browser" | "phone" {
  if (carrier === "browser") return "browser";
  return "phone";
}