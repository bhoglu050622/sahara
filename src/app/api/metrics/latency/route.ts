import { NextResponse } from "next/server";
import { appendLatencyRecord, summarizeStoredLatency } from "@/lib/server/latency-log";

export async function GET() {
  const summary = summarizeStoredLatency(50);
  return NextResponse.json(summary);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { voiceToVoiceMs?: number; source?: string };
  const ms = body.voiceToVoiceMs;
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0 || ms > 120_000) {
    return NextResponse.json({ error: "voiceToVoiceMs required" }, { status: 400 });
  }
  const source =
    body.source === "gateway"
      ? "gateway"
      : body.source === "browser" || body.source === "browser-l1"
        ? "browser"
        : undefined;
  appendLatencyRecord({ voiceToVoiceMs: Math.round(ms), source });
  return NextResponse.json({ ok: true });
}