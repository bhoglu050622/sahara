"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { VoiceWaveform } from "@/components/landing/voice-waveform";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { id: "hi", label: "Hindi", greeting: "सुप्रभात पापा जी, मैं सहारा बोल रही हूँ। आज हल्की कसरत से शुरू करें।" },
  { id: "en", label: "English", greeting: "Good morning, Papa ji. I'm Sahara — let's begin with gentle movement." },
  { id: "pa", label: "Punjabi", greeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ, ਮੈਂ ਸਹਾਰਾ ਬੋਲ ਰਹੀ ਹਾਂ। ਅਜ ਹਲਕੀ ਕਸਰਤ ਨਾਲ ਸ਼ੁਰੂ ਕਰੀਏ।" },
  { id: "ta", label: "Tamil", greeting: "காலை வணக்கம் பாபா ஜி, நான் சகாரா. இன்று மெதுவான பயிற்சியில் தொடங்குவோம்." },
  { id: "kn", label: "Kannada", greeting: "ಶುಭೋದಯ ಪಾಪಾ ಜಿ, ನಾನು ಸಹಾರಾ. ಇಂದು ಸೌಮ್ಯ ವ್ಯಾಯಾಮದಿಂದ ಪ್ರಾರಂಭಿಸೋಣ." },
  { id: "bn", label: "Bengali", greeting: "শুভ সকাল পাপা জি, আমি সাহারা। আজই নরম ব্যায়াম দিয়ে শুরু করি।" },
  { id: "mr", label: "Marathi", greeting: "सुप्रभात पापा जी, मी सहारा आहे. आज हलक्या व्यायामाने सुरुवात करूया." },
  { id: "te", label: "Telugu", greeting: "శుభోదయం పాపా జీ, నేను సహారా. ఈ రోజు మెల్లగా వ్యాయామంతో ప్రారంభిద్దాం." },
  { id: "gu", label: "Gujarati", greeting: "સુપ્રભાત પાપા જી, હું સહારા છું. આજે હળવા વ્યાયામથી શરૂ કરીએ." },
  { id: "ml", label: "Malayalam", greeting: "സുപ്രഭാതം പാപാ ജി, ഞാൻ സഹാരാ. ഇന്ന് മൃദുവായ വ്യായാമത്തോടെ തുടങ്ങാം." },
] as const;

export function LanguageShowcase({ className }: { className?: string }) {
  const [active, setActive] = useState<(typeof LANGUAGES)[number]["id"]>("hi");
  const current = LANGUAGES.find((l) => l.id === active) ?? LANGUAGES[0];

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <p className="font-mono text-caption font-semibold text-ink-3">Voice</p>
      <h3 className="mt-1 font-display text-title font-semibold">14-language morning greetings</h3>
      <p className="mt-2 text-small text-ink-2">Tap a language — the same warm check-in, in their script.</p>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Language samples">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.id}
            type="button"
            role="tab"
            aria-selected={active === lang.id}
            className={cn(
              "rounded-full border px-3 py-1.5 text-caption font-semibold transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neem-700",
              active === lang.id
                ? "border-neem-700 bg-neem-700 text-sheet"
                : "border-ink/15 bg-paper text-ink-2 hover:border-neem-700/40 hover:text-ink",
            )}
            onClick={() => setActive(lang.id)}
          >
            {lang.label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          role="tabpanel"
          className="mt-5 flex flex-1 flex-col justify-between rounded-lg border border-rule bg-paper-2 p-4"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
        >
          <p className="text-lead leading-relaxed text-ink" lang={current.id === "en" ? "en" : undefined}>
            {current.greeting}
          </p>
          <VoiceWaveform className="mt-4" active />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}