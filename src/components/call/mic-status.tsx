"use client";

import type { MicCheck } from "@/lib/client/voice";

export type MicStatus =
  | { kind: "idle" }
  | { kind: "off" }
  | { kind: "starting"; text?: string }
  | { kind: "listening"; text?: string }
  | { kind: "heard"; text: string }
  | { kind: "hint"; text: string; code?: string }
  | { kind: "error"; text: string; code?: string };

type Pick = (en: string, hi: string) => string;

export function micCheckToError(r: MicCheck): string {
  if (r === "denied") return "not-allowed";
  if (r === "no-device") return "audio-capture";
  if (r === "insecure") return "insecure";
  if (r === "unsupported") return "unsupported";
  return "start-failed";
}

/** Plain-language reason plus the fix, so a mic failure is never silent. */
export function micErrorText(err: string, pick: Pick): string {
  switch (err) {
    case "not-allowed":
    case "service-not-allowed":
      return pick(
        "Microphone is blocked for this site. Click the lock icon left of the address bar, set Microphone to Allow, then reload. On a Mac also check System Settings → Privacy & Security → Microphone → Chrome.",
        "इस साइट के लिए माइक बंद है। एड्रेस बार के बाएँ ताले वाले निशान पर क्लिक करें, Microphone को Allow करें और पेज रीलोड करें। Mac पर System Settings → Privacy & Security → Microphone में Chrome चालू करें।",
      );
    case "audio-capture":
      return pick(
        "No working microphone found. Check that a mic is connected and not used by another app (Zoom, Meet). On a Mac: System Settings → Privacy & Security → Microphone → turn on Chrome, then restart Chrome.",
        "कोई माइक नहीं मिला। देखें कि माइक लगा है और कोई दूसरा ऐप (Zoom, Meet) उसे इस्तेमाल नहीं कर रहा। Mac पर System Settings → Privacy & Security → Microphone में Chrome चालू करके Chrome फिर से खोलें।",
      );
    case "network":
      return pick(
        "Chrome's speech service could not be reached. Check your internet (VPNs and some office networks block it), then tap Try mic again.",
        "Chrome की आवाज़ सेवा से जुड़ नहीं पाए। इंटरनेट देखें (VPN या ऑफ़िस नेटवर्क इसे रोक सकते हैं), फिर 'माइक फिर चालू करें' दबाएँ।",
      );
    case "language-not-supported":
      return pick(
        "This browser can't recognise this language. Switch the language to English or use the buttons below.",
        "यह ब्राउज़र इस भाषा को नहीं पहचान पा रहा। भाषा English करें या नीचे के बटन इस्तेमाल करें।",
      );
    case "insecure":
      return pick("The microphone only works on an https:// address.", "माइक सिर्फ़ https:// पते पर चलता है।");
    case "unsupported":
      return pick(
        "This browser has no speech recognition. Use Chrome or Edge, or answer with the buttons and keypad below.",
        "इस ब्राउज़र में आवाज़ पहचान नहीं है। Chrome या Edge इस्तेमाल करें, या नीचे बटन और कीपैड से जवाब दें।",
      );
    default:
      return pick(
        `The microphone stopped (${err}). Tap Try mic again, or answer with the buttons and keypad below.`,
        `माइक रुक गया (${err})। 'माइक फिर चालू करें' दबाएँ, या नीचे बटन और कीपैड से जवाब दें।`,
      );
  }
}

export function MicStatusPanel({
  status,
  listening,
  voiceInput,
  pick,
  onRetry,
}: {
  status: MicStatus;
  listening: boolean;
  voiceInput: boolean;
  pick: Pick;
  onRetry: () => void;
}) {
  if (status.kind === "error") {
    return (
      <div className="rounded-2xl bg-white p-4 text-[#2A2118] ring-2 ring-[#B42318]/60" role="alert">
        <p className="text-sm font-semibold text-[#B42318]">{pick("Microphone not working", "माइक काम नहीं कर रहा")}</p>
        <p className="mt-1 text-sm leading-snug">{status.text}</p>
        {status.code && (
          <p className="mt-1 font-mono text-xs text-[#6B5E50]" data-testid="mic-error-code">
            {pick("Error code", "एरर कोड")}: {status.code}
          </p>
        )}
        <a href="/mic-test" target="_blank" rel="noreferrer" className="mt-2 block text-sm font-medium text-[#0D7C66] underline">
          {pick("Open the mic test page", "माइक टेस्ट पेज खोलें")}
        </a>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-xl bg-[#0D7C66] px-4 py-2 text-sm font-medium text-white hover:bg-[#0a6553]"
        >
          {pick("Try mic again", "माइक फिर चालू करें")}
        </button>
      </div>
    );
  }
  if (!voiceInput) return null;
  if (status.kind === "hint") {
    return (
      <div className="rounded-2xl bg-[#FFF4D6] px-4 py-3 text-sm text-[#2A2118]" role="status" aria-live="polite">
        <p className="leading-snug">{status.text}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs">
          {status.code && <span className="font-mono text-[#6B5E50]">{status.code}</span>}
          <a href="/mic-test" target="_blank" rel="noreferrer" className="font-medium text-[#0D7C66] underline">
            {pick("Mic test", "माइक टेस्ट")}
          </a>
        </p>
      </div>
    );
  }
  if (status.kind === "heard") {
    return (
      <p className="text-center text-sm text-white/80" aria-live="polite">
        {pick("Heard", "सुना")}: &ldquo;{status.text}&rdquo;
      </p>
    );
  }
  if (!listening) return null;
  if (status.kind === "listening" && status.text) {
    return (
      <p className="text-center text-white/85" aria-live="polite">
        &ldquo;{status.text}&rdquo;
      </p>
    );
  }
  if (status.kind === "starting") {
    return <p className="text-center text-sm text-white/60">{status.text ?? pick("Turning the mic on…", "माइक चालू हो रहा है…")}</p>;
  }
  if (status.kind === "listening") {
    return <p className="text-center text-sm text-white/60">{pick("Mic is on. Speak now.", "माइक चालू है। अब बोलिए।")}</p>;
  }
  return null;
}
