"use client";

import { useState } from "react";
import { Loader2, Mic } from "lucide-react";
import { BilingualLine } from "@/components/hydrogen/bilingual";
import { PressSpring, Reveal } from "@/components/ui/motion-primitives";

const btn =
  "min-h-11 rounded-btn focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50";

type Rec = {
  lang: string;
  start: () => void;
  onresult: ((ev: { results?: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
};

export function VoiceNoteCard({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dictate = () => {
    setError(null);
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Dictation needs a browser with microphone support. You can type your note below.");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.onresult = (ev) => {
      const heard = ev.results?.[0]?.[0]?.transcript ?? "";
      if (heard) setText(`Papa ji, Rohit ne kaha hai ki ${heard}`);
    };
    try {
      rec.start();
    } catch {
      setError("Microphone access was blocked. Type your note instead.");
    }
  };

  const save = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/messages/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error("save");
      setSaved(body);
      setText("");
      onSaved();
    } catch {
      setError("Could not save the note. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Reveal>
      <section className="rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)]">
        <h2 className="font-display text-h3 font-semibold">Rohit&apos;s note for 7:15 AM</h2>
        <p className="mt-1 text-body text-ink-2">Dictate a morning encouragement for Papa ji.</p>
        <label className="mt-3 block">
          <span className="sr-only">Note for Papa ji</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-28 w-full min-w-0 rounded-btn border border-rule bg-paper p-3 text-body focus-visible:outline-none focus-visible:shadow-focus"
            placeholder="Papa ji, Rohit ne kaha hai ki kal aap dhoop mein 5 minute baithna"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <PressSpring type="button" onClick={dictate} className={`${btn} inline-flex min-h-14 items-center gap-2 border border-rule bg-sheet px-4 text-body font-bold`}>
            <Mic className="size-5" aria-hidden />
            Dictate
          </PressSpring>
          <PressSpring type="button" disabled={busy || !text.trim()} onClick={() => void save()} className={`${btn} min-h-14 bg-terracotta px-4 text-body font-bold text-sheet`}>
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
            Save for the morning call
          </PressSpring>
        </div>
        {error ? (
          <p className="mt-3 text-body text-laal-dark" role="alert">
            {error}
          </p>
        ) : null}
        {saved ? (
          <BilingualLine
            roman={saved}
            devanagari="पापा जी, रोहित ने कहा है कि कल आप धूप में 5 मिनट बैठना"
            romanClassName="mt-3 text-body"
          />
        ) : null}
      </section>
    </Reveal>
  );
}