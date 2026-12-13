"use client";

import { useEffect, useRef, useState } from "react";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export function GoogleSignInButton({ onProfile }: { onProfile: (name: string) => void }) {
  const [note, setNote] = useState<string | null>(null);
  const onProfileRef = useRef(onProfile);

  useEffect(() => {
    onProfileRef.current = onProfile;
  }, [onProfile]);

  useEffect(() => {
    if (!CLIENT_ID || typeof window === "undefined") return;
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const idToken = hash.get("id_token");
    if (!idToken) return;
    const payload = idToken.split(".")[1];
    if (!payload) return;
    try {
      const json = JSON.parse(decodeBase64UrlUtf8(payload)) as { name?: string };
      if (json.name) onProfileRef.current(json.name);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch {
      queueMicrotask(() => setNote("Google did not return a name. Continue with WhatsApp."));
    }
  }, []);

  const start = () => {
    if (!CLIENT_ID) {
      setNote("Continue with your WhatsApp number to open Rohit's view.");
      return;
    }
    const redirect = `${window.location.origin}${window.location.pathname}`;
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", CLIENT_ID);
    url.searchParams.set("redirect_uri", redirect);
    url.searchParams.set("response_type", "id_token");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("nonce", crypto.randomUUID());
    window.location.href = url.toString();
  };

  return (
    <div>
      <button
        type="button"
        onClick={start}
        className="sahara-btn flex min-h-14 w-full items-center justify-center gap-3 rounded-btn border border-rule bg-sheet text-body font-bold text-ink"
      >
        <GoogleMark />
        Continue with Google
      </button>
      {note ? <p className="mt-2 text-caption text-ink-3">{note}</p> : null}
    </div>
  );
}

function decodeBase64UrlUtf8(segment: string): string {
  const b64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z" />
      <path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.9 10.7A5.4 5.4 0 0 1 3.6 9c0-.6.1-1.2.3-1.7V5H.9A9 9 0 0 0 0 9c0 1.4.3 2.8.9 4l3-2.3z" />
      <path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.4 1.3L15 2.3A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z" />
    </svg>
  );
}
