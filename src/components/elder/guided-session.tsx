"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CallScreen, type CallScreenMode } from "@/components/call/call-screen";
import { SessionStopBar } from "@/components/pages/elder-session/session-stop-bar";
import { SessionControls } from "@/components/pages/elder-session/session-controls";
import { SessionHeader } from "@/components/pages/elder-session/session-header";
import styles from "@/components/pages/elder-session/guided-session.module.css";
import { useI18n } from "@/components/i18n-provider";

function dispatchKey(key: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
}

function clickByLabel(root: HTMLElement | null, needle: string) {
  if (!root) return false;
  const buttons = root.querySelectorAll<HTMLButtonElement>("button");
  for (const btn of buttons) {
    if (btn.textContent?.includes(needle)) {
      btn.click();
      return true;
    }
  }
  return false;
}

export function GuidedSession({ mode }: { mode: CallScreenMode }) {
  const embedRef = useRef<HTMLDivElement>(null);
  const { pick } = useI18n();
  const [speaking, setSpeaking] = useState(false);
  const [sessionLive, setSessionLive] = useState(false);

  const fireStop = useCallback(() => {
    dispatchKey("9");
    const stopKey = embedRef.current?.querySelector<HTMLButtonElement>('[data-testid="call-stop-key"]');
    stopKey?.click();
  }, []);

  const firePain = useCallback((level: "kam" | "thoda" | "bahut") => {
    const hi = { kam: "कम", thoda: "थोड़ा", bahut: "बहुत" }[level];
    if (!clickByLabel(embedRef.current, hi)) {
      dispatchKey(level === "kam" ? "1" : level === "thoda" ? "2" : "3");
    }
  }, []);

  const fireRepeat = useCallback(() => {
    const ptt = embedRef.current?.querySelector<HTMLButtonElement>('[data-testid="push-to-talk"]');
    if (ptt && !ptt.disabled) {
      ptt.click();
      return;
    }
    clickByLabel(embedRef.current, pick("Start call now", "अभी कॉल करें"));
  }, [pick]);

  const firePause = useCallback(() => {
    fireStop();
  }, [fireStop]);

  useEffect(() => {
    const root = embedRef.current;
    if (!root) return;

    const readLive = () => {
      const active = Boolean(root.querySelector('[data-testid="push-to-talk"]'));
      setSessionLive(active);
      const dot = root.querySelector(".bg-neem-300");
      setSpeaking(Boolean(dot));
    };

    readLive();
    const observer = new MutationObserver(() => readLive());
    observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    const timer = window.setInterval(readLive, 800);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className={styles.guidedRoot}>
      <SessionHeader speaking={speaking} active={sessionLive} />
      {sessionLive ? (
        <div className="mx-auto mb-4 min-w-0 max-w-[560px]">
          <SessionControls onPain={firePain} onRepeat={fireRepeat} onPause={firePause} />
        </div>
      ) : null}
      <div
        ref={embedRef}
        className={`${styles.embed} mx-auto min-w-0 max-w-[560px] pb-[calc(var(--elder-nav-height)+8.5rem)] [&_section[aria-label='Call details']]:hidden`}
      >
        <CallScreen mode={mode} />
      </div>
      <SessionStopBar onStop={fireStop} />
    </div>
  );
}