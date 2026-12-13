import { afterEach, describe, expect, it, vi } from "vitest";
import { LOCALES } from "@/lib/content/locales";
import { probeUtteranceForLocale } from "@/lib/demo/judge-probe-samples";
import { runSafetyProbe } from "@/lib/demo/safety-probe";
import { computeDeepHealth } from "@/lib/demo/deep-health";
import { JUDGE_SCENARIOS } from "@/lib/demo/judge-scenarios";
import {
  GATEWAY_CONNECT_TIMEOUT_MS,
  GATEWAY_L2_FALLBACK_MESSAGE,
  GatewayCallTransport,
} from "@/lib/client/gateway-client";
import { resetSaharaEnvCache } from "@/lib/env";
import { downsample16kTo8k } from "../services/voice-gateway/src/audio/resample";
import { BrowserCarrierSession } from "../services/voice-gateway/src/carriers/browser";

describe("judge mode safety probe", () => {
  it("detects tier-1 chest pain offline for all 14 locales", () => {
    for (const locale of LOCALES) {
      const utterance = probeUtteranceForLocale(locale);
      const { match, latencyMs } = runSafetyProbe(utterance, locale);
      expect(match, `${locale}: ${utterance}`).not.toBeNull();
      expect(match?.tier).toBe(1);
      expect(match?.category).toBe("chest");
      expect(latencyMs).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("judge scenarios", () => {
  it("defines presenter scenarios including hip limits", () => {
    expect(JUDGE_SCENARIOS.map((s) => s.id)).toEqual([
      "golden-hindi",
      "punjabi-20s",
      "red-flag-stop",
      "hip-limits",
    ]);
  });
});

describe("deep health rung", () => {
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
    delete process.env.GATEWAY_PUBLIC_WSS_URL;
    delete process.env.SAHARA_DEMO_RUNG;
    resetSaharaEnvCache();
  });

  it("suggests L2 when gateway and Sarvam are absent", () => {
    const snap = computeDeepHealth({ gatewayOk: false });
    expect(snap.suggestedRung).toBe(2);
  });

  it("suggests L1 when gateway and Sarvam are present", () => {
    process.env.SARVAM_API_KEY = "test-key";
    process.env.GATEWAY_PUBLIC_WSS_URL = "wss://example.test";
    resetSaharaEnvCache();
    const snap = computeDeepHealth({ gatewayOk: true, sarvamOk: true });
    expect(snap.suggestedRung).toBe(1);
  });

  it("suggests L2 when gateway is up but Sarvam probe failed", () => {
    process.env.SARVAM_API_KEY = "test-key";
    resetSaharaEnvCache();
    const snap = computeDeepHealth({ gatewayOk: true, sarvamOk: false });
    expect(snap.suggestedRung).toBe(2);
  });
});

describe("gateway client fallback", () => {
  it("notifies fallback when connect exceeds the deadline", () => {
    vi.useFakeTimers();
    const events: string[] = [];
    class HangingWs {
      static OPEN = 1;
      static CONNECTING = 0;
      readyState = HangingWs.CONNECTING;
      addEventListener() {}
      close() {}
      send() {}
    }
    vi.stubGlobal("WebSocket", HangingWs as unknown as typeof WebSocket);
    const transport = new GatewayCallTransport({
      url: "wss://test/hanging",
      onEvent: () => {},
      onFallback: (r) => events.push(r),
    });
    transport.connect();
    vi.advanceTimersByTime(GATEWAY_CONNECT_TIMEOUT_MS + 10);
    expect(events[0]).toBe(GATEWAY_L2_FALLBACK_MESSAGE);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("notifies fallback when the socket closes mid-call", () => {
    const events: string[] = [];
    class MockWs {
      static OPEN = 1;
      readyState = MockWs.OPEN;
      send() {
        /* mock */
      }
      addEventListener(type: string, fn: () => void) {
        if (type === "close") this.onClose = fn;
      }
      onClose?: () => void;
      close() {
        this.onClose?.();
      }
    }
    vi.stubGlobal("WebSocket", MockWs as unknown as typeof WebSocket);
    const transport = new GatewayCallTransport({
      url: "wss://test/browser",
      onEvent: () => {},
      onFallback: (r) => events.push(r),
    });
    transport.connect();
    (transport as unknown as { ws: MockWs }).ws.onClose?.();
    expect(events[0]).toBe(GATEWAY_L2_FALLBACK_MESSAGE);
    vi.unstubAllGlobals();
  });
});

describe("browser carrier", () => {
  it("downsamples 16 kHz PCM to 8 kHz mulaw frames for STT", () => {
    const carrier = new BrowserCarrierSession({
      callId: "c1",
      elderId: "e1",
      persona: "hi",
    });
    const frames: Uint8Array[] = [];
    carrier.attach({
      onStart: () => {},
      onMedia: (f) => frames.push(f.payload),
      onDtmf: () => {},
      onHangup: () => {},
    });
    const pcm = new Int16Array(320);
    pcm.fill(1000);
    carrier.sendPcm16k(pcm);
    expect(frames.length).toBe(1);
    expect(frames[0]!.length).toBe(downsample16kTo8k(pcm).length);
  });
});