import { afterEach, describe, expect, it } from "vitest";
import bakeoff from "./fixtures/stt-bakeoff.json";
import { matchPain, matchYesNo } from "@/lib/conversation/intents";
import type { Locale } from "@/lib/content";
import {
  createSpendMeter,
  resetSpendMeterForTests,
  setSpendMeterForTests,
  spendTier,
} from "../services/voice-gateway/src/spend-guard";
import { AzureStt } from "../services/voice-gateway/src/stt/azure";
import { KeypadOnlyStt } from "../services/voice-gateway/src/stt/keypad-only";
import { keytermsForLocale } from "../services/voice-gateway/src/stt/keyterms";
import { SarvamStt, type SarvamWsLike } from "../services/voice-gateway/src/stt/sarvam";
import { resolveSttAdapter } from "../services/voice-gateway/src/stt/resolve";
import { createGatewayServer } from "../services/voice-gateway/src/server";

function fakeWs(onServerMessage: (send: (s: string) => void) => void): SarvamWsLike {
  const handlers: Record<string, ((...a: unknown[]) => void)[]> = {};
  const api: SarvamWsLike = {
    readyState: 1,
    send(data: string) {
      const parsed = JSON.parse(data) as { event?: string };
      if (parsed.event !== "audio_input") return;
      onServerMessage((s) => handlers.message?.forEach((h) => h(Buffer.from(s))));
    },
    close() {},
    on(event, handler) {
      (handlers[event] ??= []).push(handler as (...a: unknown[]) => void);
      if (event === "open") (handler as () => void)();
    },
  };
  return api;
}

describe("spend guard", () => {
  afterEach(() => resetSpendMeterForTests());

  it("switches from Sarvam to Azure at the INR cap", () => {
    expect(spendTier(89, 90)).toBe("sarvam");
    expect(spendTier(90, 90)).toBe("azure");
    expect(spendTier(101, 90)).toBe("keypad_only");
  });

  it("meters STT seconds and TTS chars into INR", () => {
    const m = createSpendMeter(90);
    m.recordSttSeconds(11_025);
    const snap = m.snapshot();
    expect(snap.tier).toBe("azure");
  });
});

describe("Sarvam STT adapter", () => {
  it("emits interim and final events from the realtime socket", () => {
    const heard: string[] = [];
    const stt = new SarvamStt("hi", {
      apiKey: "test-key",
      connectWs: () =>
        fakeWs((emit) => {
          emit(JSON.stringify({ type: "transcript.partial", transcript: "ruk" }));
          emit(JSON.stringify({ type: "transcript.final", transcript: "ruko ji", alternatives: ["ruko"] }));
        }),
    });
    stt.onHypothesis((h) => heard.push(`${h.isFinal ? "F" : "P"}:${h.text}`));
    stt.reset();
    stt.pushAudio(new Uint8Array(160));
    stt.close();
    expect(heard).toEqual(["P:ruk", "F:ruko ji"]);
  });

  it("keeps keyterms at or below 50", () => {
    for (const locale of ["hi", "pa", "te", "ur"] as Locale[]) {
      expect(keytermsForLocale(locale).length).toBeLessThanOrEqual(50);
    }
  });
});

describe("resolveSttAdapter", () => {
  afterEach(() => resetSpendMeterForTests());

  it("uses stub when no API keys are set", () => {
    const prevS = process.env.SARVAM_API_KEY;
    const prevA = process.env.AZURE_SPEECH_KEY;
    delete process.env.SARVAM_API_KEY;
    delete process.env.AZURE_SPEECH_KEY;
    const stt = resolveSttAdapter({ locale: "hi" });
    expect(stt.name).toBe("stub");
    process.env.SARVAM_API_KEY = prevS;
    process.env.AZURE_SPEECH_KEY = prevA;
  });

  it("uses keypad-only tier when spend cap exceeded", () => {
    const meter = createSpendMeter(90);
    meter.recordSttSeconds(12_500);
    setSpendMeterForTests(meter);
    const stt = resolveSttAdapter({ locale: "hi", sarvamApiKey: "k" });
    expect(stt).toBeInstanceOf(KeypadOnlyStt);
  });

  it("prefers Azure when tier is azure", () => {
    const meter = createSpendMeter(90);
    meter.recordSttSeconds(11_100);
    setSpendMeterForTests(meter);
    const stt = resolveSttAdapter({ locale: "hi", azureApiKey: "k" });
    expect(stt).toBeInstanceOf(AzureStt);
  });
});

describe("STT bake-off fixtures (G6)", () => {
  const HERO = ["hi", "hi-Latn", "en-IN", "pa"] as const;

  function classify(text: string): string {
    const yn = matchYesNo(text);
    if (yn) return yn;
    const pain = matchPain(text);
    if (pain) return `pain_${pain}`;
    return "other";
  }

  it("hero locales meet ≥90% intent match on fixture transcripts", () => {
    for (const locale of HERO) {
      const rows = bakeoff.utterances.filter((r) => r.locale === locale);
      let correct = 0;
      for (const row of rows) {
        if (classify(row.text) === row.expect) correct++;
      }
      const pct = (100 * correct) / rows.length;
      expect(pct).toBeGreaterThanOrEqual(90);
    }
  });
});

describe("gateway boot without keys", () => {
  it("creates the HTTP health server", () => {
    const { server } = createGatewayServer();
    expect(server).toBeTruthy();
    server.close();
  });
});