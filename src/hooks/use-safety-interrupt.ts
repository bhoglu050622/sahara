"use client";

import { useCallback, useEffect, useRef } from "react";

export type SafetyTrigger = "dtmf_9" | "keyword_ruko" | "ui_stop_9" | "pain_bahut" | "red_flag_phrase";

type Sink = { pause: () => void; currentTime?: number };

const RUKO = /\bruko\b|रुको|रुकें|रुकिए/i;

function stopSinks(sinks: Array<Sink | null | undefined>) {
  for (const sink of sinks) {
    if (!sink) continue;
    try {
      sink.pause();
      if (typeof sink.currentTime === "number") sink.currentTime = 0;
    } catch {
      /* already stopped */
    }
  }
}

function beaconStop(body: string) {
  const blob = new Blob([body], { type: "application/json" });
  const sent = typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/v4/safety/stop", blob);
  if (!sent) {
    void fetch("/api/v4/safety/stop", {
      method: "POST",
      body,
      keepalive: true,
      headers: { "Content-Type": "application/json" },
    }).catch(() => undefined);
  }
}

export function useSafetyInterrupt(opts: {
  active: boolean;
  listen: boolean;
  sessionId: string;
  getSinks: () => Array<Sink | null | undefined>;
  onStop: (trigger: SafetyTrigger) => void;
}) {
  const optsRef = useRef(opts);

  useEffect(() => {
    optsRef.current = opts;
  }, [opts]);

  const interrupt = useCallback((trigger: SafetyTrigger, transcript?: string) => {
    const started = performance.now();
    stopSinks(optsRef.current.getSinks());
    const latencyMs = Math.max(0, Math.round(performance.now() - started));
    beaconStop(
      JSON.stringify({
        sessionId: optsRef.current.sessionId,
        trigger,
        latencyMs,
        transcript,
      }),
    );
    optsRef.current.onStop(trigger);
  }, []);

  const noteUtterance = useCallback(
    (text: string) => {
      if (RUKO.test(text)) interrupt("keyword_ruko", text.slice(0, 280));
    },
    [interrupt],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "9" || !optsRef.current.active) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      event.preventDefault();
      interrupt("dtmf_9");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [interrupt]);

  useEffect(() => {
    if (!opts.listen) return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "hi-IN";
    rec.onresult = (event) => {
      const chunk = event.results?.[event.results.length - 1]?.[0]?.transcript ?? "";
      if (RUKO.test(chunk)) interrupt("keyword_ruko", chunk.slice(0, 280));
    };
    rec.onerror = () => undefined;
    try {
      rec.start();
    } catch {
      return;
    }
    return () => {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    };
  }, [opts.listen, interrupt]);

  return { interrupt, noteUtterance };
}

type SpeechRec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
};
