import { PROMPTS } from "@/v3/domain/prompts";
import { manifestEntry } from "@/v3/telephony/clips";

export const dynamic = "force-dynamic";

function promptIdsUsed(): string[] {
  return Object.keys(PROMPTS);
}

export async function GET() {
  const ids = promptIdsUsed();
  const clips: Record<string, Record<string, string | "missing">> = {};
  const missing: string[] = [];
  for (const id of ids) {
    const entry = manifestEntry(id);
    clips[id] = entry;
    if (Object.values(entry).some((v) => v === "missing")) missing.push(id);
  }
  return Response.json({ clips, missing, count: ids.length });
}