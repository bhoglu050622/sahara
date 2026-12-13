import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { URL, fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { CallRunner } from "./runner";
import { V3CallRunner } from "./v3-runner";
import { BrowserCarrierSession } from "./carriers/browser";
import { FakeCarrierSession } from "./carriers/fake";
import { VobizCarrierSession, inboundTrackIsCaller } from "./carriers/vobiz";
import { parseVobizInbound } from "./carriers/vobiz-protocol";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { fetchCallContext } from "./web-client";
import { verifyStreamParams, streamExpired } from "./stream-sign";
import { resolveSttAdapter } from "./stt/resolve";
import type { SttScriptLine } from "./stt/types";
import { isLocale, type Locale } from "@/lib/content";
import { personaSttScript } from "../../../tools/call-sim/personas";
import { probeSarvamApi } from "@/lib/demo/sarvam-probe";
import { VoiceProviderController } from "./live/voice-controller";
import { geminiLiveConfigured, geminiLiveForced, livePhoneModels } from "./live/gemini-live-phone";

const PORT = Number(process.env.GATEWAY_PORT ?? process.env.PORT ?? 8080);

function gatewayUsesV3Flow(): boolean {
  return process.env.SAHARA_GATEWAY_FLOW?.trim() !== "legacy";
}

type WsInbound =
  | { type: "media"; payload: string }
  | { type: "pcm16k"; payload: string }
  | { type: "dtmf"; digit: string }
  | { type: "hangup" }
  | { type: "tick"; simMs: number };

function parseQuery(url: string): URLSearchParams {
  return new URL(url, "http://127.0.0.1").searchParams;
}

export function createGatewayServer() {
  const server = createServer((req, res) => {
    if (req.url === "/health" || req.url?.startsWith("/health?")) {
      void (async () => {
        const sarvam = await probeSarvamApi(process.env.SARVAM_API_KEY);
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          JSON.stringify({
            ok: true,
            service: "voice-gateway",
            carrier: process.env.CARRIER?.trim() || "fake",
            stt: process.env.STT?.trim() || "stub",
            mode: process.env.SAHARA_MODE?.trim() || "demo",
            sarvam: { ok: sarvam.ok, detail: sarvam.detail },
            // Presence only, never the key. Auto-fallback needs GEMINI_API_KEY; the handshake itself is checked per call.
            geminiLiveFallback: geminiLiveConfigured(),
            geminiLive: {
              configured: geminiLiveConfigured(),
              forced: geminiLiveForced(),
              provider: geminiLiveForced() ? "gemini-live" : "sarvam",
              models: livePhoneModels(),
            },
          }),
        );
      })().catch(() => {
        res.writeHead(503, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: false, service: "voice-gateway" }));
      });
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const path = req.url?.split("?")[0];
    if (path !== "/fake" && path !== "/browser" && path !== "/vobiz") {
      socket.destroy();
      return;
    }
    const q = parseQuery(req.url ?? "");
    const callId = q.get("callId") ?? q.get("sid") ?? "";
    const elderId = q.get("elderId") ?? "";
    const attempt = q.get("attempt") ?? "1";
    const exp = q.get("exp") ?? String(Math.floor(Date.now() / 1000) + 3600);
    const sig = q.get("sig") ?? "";
    const persona = q.get("persona") ?? "hi";
    const sim = q.get("sim") === "1";

    if (!callId || !elderId) {
      socket.destroy();
      return;
    }
    const okSig =
      verifyStreamParams({ callId, elderId, attempt, exp }, sig) && !streamExpired(exp);
    if (!okSig && process.env.SAHARA_MODE === "live") {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      if (path === "/vobiz") {
        void handleVobizCall(ws, { callId, elderId, persona, sim });
        return;
      }
      void handleCall(ws, { callId, elderId, persona, carrier: path === "/browser" ? "browser" : "fake" });
    });
  });

  return { server, wss };
}

async function handleVobizCall(
  ws: import("ws").WebSocket,
  opts: { callId: string; elderId: string; persona: string; sim?: boolean },
): Promise<void> {
  // Vobiz sends "start" right after the upgrade. Buffer frames that arrive while we
  // check the allow-list, otherwise "start" is lost and no audio is ever played.
  const early: unknown[] = [];
  let earlyClosed = false;
  const bufferEarly = (raw: unknown) => early.push(raw);
  const markClosed = () => {
    earlyClosed = true;
  };
  ws.on("message", bufferEarly);
  ws.on("close", markClosed);
  if (process.env.SAHARA_MODE === "live") {
    try {
      const ctx = await fetchCallContext(opts.elderId);
      if (ctx.phone && !isAllowedPhone(ctx.phone)) {
        ws.close(4403, "not allow-listed");
        return;
      }
    } catch {
      /* allow-list enforced again in web placeCall */
    }
  }

  const callLocale: Locale = isLocale(opts.persona) ? (opts.persona as Locale) : "hi";
  const demoMode = process.env.SAHARA_MODE?.trim() !== "live";
  const useScript = opts.sim === true && demoMode;
  const script: SttScriptLine[] = useScript ? personaSttScript(opts.persona) : [];
  const stt = resolveSttAdapter({
    locale: callLocale,
    script: script.length > 0 ? script : undefined,
  });
  const carrier = new VobizCarrierSession(
    {
      callId: opts.callId,
      elderId: opts.elderId,
      carrier: "vobiz",
      encoding: "mulaw8k",
      persona: opts.persona,
    },
    (data) => ws.send(data),
  );
  // Late-bound so the runner's TTS-failure hook can reach the controller that wraps it.
  let controller: VoiceProviderController | null = null;
  const runner = gatewayUsesV3Flow()
    ? new V3CallRunner({
        onTtsFailure: (err, line) => controller?.onPrimaryTtsFailure(err, line),
        onFlowStartFailure: (err) =>
          controller?.fallback("flow_start_failed:" + (err instanceof Error ? err.message : String(err)).slice(0, 60)),
      })
    : new CallRunner();
  controller = new VoiceProviderController({ carrier, runner, stt, scripted: script.length > 0 });
  let started = false;

  carrier.attach({
    onStart: (meta) => {
      started = true;
      controller.start(meta);
    },
    onMedia: (frame) => controller.onMedia(frame.payload),
    onDtmf: (digit) => controller.onDtmf(digit),
    onHangup: () => void controller.onHangup(),
  });

  ws.on("message", (raw) => {
    const msg = parseVobizInbound(String(raw));
    if (!msg) return;
    if (msg.event === "start") {
      carrier.onStreamStart(msg.start.streamId);
      return;
    }
    if (msg.event === "media" && inboundTrackIsCaller(msg.media.track)) {
      carrier.onMediaPayload(msg.media.payload);
      return;
    }
    if (msg.event === "dtmf") {
      const digit = msg.digit ?? msg.dtmf?.digit ?? "";
      if (digit) carrier.onDtmfDigit(digit);
      return;
    }
    if (msg.event === "clearedAudio") {
      carrier.onClearedAudio();
    }
  });

  ws.on("close", () => {
    if (started) carrier.onSocketClosed();
    carrier.dispose();
  });

  ws.off("message", bufferEarly);
  ws.off("close", markClosed);
  console.log("[sahara-gateway] vobiz stream " + opts.callId.slice(0, 8) + " ready, replaying " + early.length + " early frame(s)");
  for (const raw of early.splice(0)) ws.emit("message", raw);
  if (earlyClosed) ws.emit("close");
}

async function handleCall(
  ws: import("ws").WebSocket,
  opts: { callId: string; elderId: string; persona: string; carrier: "fake" | "browser" },
): Promise<void> {
  const callLocale: Locale = isLocale(opts.persona) ? (opts.persona as Locale) : "hi";
  const useScript = opts.carrier === "fake";
  const script: SttScriptLine[] = useScript ? personaSttScript(opts.persona) : [];
  const stt = resolveSttAdapter({
    locale: callLocale,
    script: script.length > 0 ? script : undefined,
  });

  const fakeCarrier =
    opts.carrier === "browser"
      ? null
      : new FakeCarrierSession({
          callId: opts.callId,
          elderId: opts.elderId,
          carrier: "fake",
          encoding: "mulaw8k",
          persona: opts.persona,
        });
  const browserCarrier =
    opts.carrier === "browser"
      ? new BrowserCarrierSession({
          callId: opts.callId,
          elderId: opts.elderId,
          persona: opts.persona,
        })
      : null;
  const carrier = fakeCarrier ?? browserCarrier!;

  const mirror = (evt: unknown) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(evt));
  };
  const runner = new CallRunner({ onMirror: mirror });

  carrier.attach({
    onStart: (meta) => {
      runner
        .begin(meta, carrier, stt)
        .then(() => mirror({ type: "ready" }))
        .catch((err: unknown) => {
          // One bad call must never take the gateway down: log, close this socket,
          // and let the browser fall back to its local engine (L2).
          console.error("[sahara-gateway] call start failed:", err instanceof Error ? err.message : String(err));
          try {
            ws.close(1011, "call start failed");
          } catch {
            /* already closed */
          }
        });
    },
    onMedia: (frame) => runner.onMedia(frame.payload),
    onDtmf: (digit) => runner.onDtmf(digit),
    onHangup: () => void runner.onHangup(true),
  });

  ws.on("message", (raw) => {
    let msg: WsInbound;
    try {
      msg = JSON.parse(String(raw)) as WsInbound;
    } catch {
      return;
    }
    if (msg.type === "media" && fakeCarrier) {
      const buf = Buffer.from(msg.payload, "base64");
      fakeCarrier.sendMedia({ encoding: "mulaw8k", payload: buf });
    } else if (msg.type === "pcm16k" && browserCarrier) {
      const buf = Buffer.from(msg.payload, "base64");
      const pcm = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
      browserCarrier.sendPcm16k(pcm);
    } else if (msg.type === "dtmf") {
      if (fakeCarrier) fakeCarrier.sendDtmf(msg.digit);
      else browserCarrier?.sendDtmf(msg.digit);
    } else if (msg.type === "tick") {
      runner.tick(msg.simMs);
      stt.tick?.(msg.simMs);
    } else if (msg.type === "hangup") {
      if (fakeCarrier) fakeCarrier.sendHangup();
      else browserCarrier?.sendHangup();
    }
  });

  ws.on("close", () => void runner.onHangup(true));
}

export function startGateway(): Promise<void> {
  const { server } = createGatewayServer();
  return new Promise((resolve) => {
    server.listen(PORT, () => {
      console.log(`[sahara-gateway] listening on :${PORT}`);
      resolve();
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  // content/ and public/clips/ are resolved from process.cwd(); run from the repo root
  // wherever the gateway is launched (launching from services/voice-gateway made every
  // TTS line fail with ENOENT, so the phone call stayed silent).
  const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
  if (!existsSync(join(process.cwd(), "content")) && existsSync(join(repoRoot, "content"))) {
    process.chdir(repoRoot);
    console.log("[sahara-gateway] cwd -> repo root");
  }
  process.on("unhandledRejection", (err) => {
    console.error("[sahara-gateway] unhandled rejection:", err instanceof Error ? err.message : String(err));
  });
  void startGateway();
}