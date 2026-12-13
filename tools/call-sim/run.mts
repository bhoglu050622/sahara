#!/usr/bin/env npx tsx
/**
 * Offline gateway persona bake — opens WSS as the fake carrier (stub STT).
 * Usage: SAHARA_ADMIN_TOKEN=… npx tsx tools/call-sim/run.mts --persona hi --gateway ws://127.0.0.1:8080
 */
import WebSocket from "ws";
import { signStreamParams } from "../../services/voice-gateway/src/stream-sign";
import { personaSttScript, PERSONA_IDS } from "./personas";

const args = process.argv.slice(2);
const persona = args[args.indexOf("--persona") + 1] ?? "hi";
const gw = args[args.indexOf("--gateway") + 1] ?? "ws://127.0.0.1:8080";
const elderId = args[args.indexOf("--elder") + 1] ?? "demo-elder-papa-ji";
const callId = `sim-${persona}-${Date.now()}`;

const exp = String(Math.floor(Date.now() / 1000) + 3600);
const sig = signStreamParams({ callId, elderId, attempt: "1", exp });
const url = `${gw.replace(/\/$/, "")}/fake?callId=${encodeURIComponent(callId)}&elderId=${encodeURIComponent(elderId)}&attempt=1&exp=${exp}&sig=${sig}&persona=${encodeURIComponent(persona)}`;

const script = personaSttScript(persona);
const maxMs = script.reduce((m, l) => Math.max(m, l.atMs), 0) + 2_000;

async function main() {
  if (!PERSONA_IDS.includes(persona as (typeof PERSONA_IDS)[number]) && persona !== "chest-pain") {
    console.warn(`Unknown persona ${persona}, using hi script.`);
  }
  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.on("error", reject);
    ws.on("open", () => {
      let t = 0;
      const iv = setInterval(() => {
        ws.send(JSON.stringify({ type: "tick", simMs: t }));
        t += 50;
        if (t > maxMs) {
          clearInterval(iv);
          if (persona === "hangup-mid") {
            ws.send(JSON.stringify({ type: "hangup" }));
          }
          ws.close();
          resolve();
        }
      }, 20);
    });
    ws.on("message", (data) => {
      const msg = JSON.parse(String(data));
      if (msg.type === "ready") process.stdout.write(`ready ${persona}\n`);
    });
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});