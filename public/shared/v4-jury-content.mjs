/** Round 2 jury pillars + unit economics — pure data for Vitest and the modal UI. */

export const JURY_PILLARS = [
  {
    id: "problem",
    title: "Problem & Market",
    weight: "25%",
    bullets: [
      "Indian parents often live apart from children in another city — Rohit in Bengaluru, Papa ji at home in Ludhiana.",
      "Gentle physio exercises drop off after hospital discharge; families cannot call every morning.",
      "Tier 1 works on a ~₹1,200 keypad phone — no app, no smartphone, no data pack.",
    ],
  },
  {
    id: "edge",
    title: "Competitive Edge & Adoption",
    weight: "25%",
    bullets: [
      "Zero app download for elders — Sahara dials out to their existing number.",
      "Native Hindi and Punjabi phone calls; respectful tone, not a chatbot UI.",
      "WhatsApp family loop to Rohit — one honest morning line, not surveillance.",
      "Optional Tier 2 smartphone upgrade: Muse.ai video companion with Dr. Neha Mehta on screen.",
    ],
  },
  {
    id: "technical",
    title: "Technical Depth",
    weight: "25%",
    bullets: [
      "DTMF key 9 stop budget under 300 ms — handled on the phone line, not only in voice AI.",
      "Sarvam STT/TTS on calls; Gemini-backed safety state machine for guardrails and Ask Sahara.",
      "100% on-device MediaPipe Pose on Tier 2 — 0 video bytes uploaded from the phone.",
      "Admin provider vault: AES-256-GCM at rest; keys never returned to the browser.",
    ],
  },
  {
    id: "risks",
    title: "Risks & Guardrails",
    weight: "25%",
    bullets: [
      "Strict non-diagnostic scope — exercise coaching only; refuses medical advice.",
      "Pain or dizziness triggers instant stop plus a 30 second calm check-in.",
      "Under 2.5 s offline fallback if venue Wi‑Fi drops — pre-recorded clips and rules keep the call moving.",
      "DPDP-aligned privacy: consent, minimal data, family visibility without exposing elder audio to the open web.",
    ],
  },
];

export const UNIT_ECONOMICS = {
  caption: "Estimated per-call cost model (estimate, not measured)",
  note:
    "Illustrative ranges for a ~10 minute morning call. Actual spend depends on carrier, caching, and whether video is used.",
  rows: [
    { line: "Outbound telephony (India mobile)", range: "₹0.35 – ₹1.20", assumption: "~10 min blended PSTN/mobile rate" },
    { line: "Sarvam STT + TTS (when live)", range: "₹0.40 – ₹1.80", assumption: "Short prompts + clipped playback; assumes partial cache hit" },
    { line: "Gemini (safety + Ask)", range: "₹0.05 – ₹0.35", assumption: "Rules-first; Gemini only for rephrase / edge cases" },
    { line: "WhatsApp template message", range: "₹0.00 – ₹0.25", assumption: "One family update per completed call" },
    { line: "Muse.ai video (Tier 2 only)", range: "₹2 – ₹8", assumption: "Optional; not part of the keypad call" },
  ],
  totalLabel: "Estimated total (Tier 1 audio, estimate)",
  totalRange: "₹0.80 – ₹3.60",
};

export function pillarCount() {
  return JURY_PILLARS.length;
}

export function allJuryText() {
  const parts = JURY_PILLARS.flatMap((p) => [p.title, ...p.bullets]);
  parts.push(UNIT_ECONOMICS.caption, UNIT_ECONOMICS.note, UNIT_ECONOMICS.totalLabel);
  for (const r of UNIT_ECONOMICS.rows) {
    parts.push(r.line, r.range, r.assumption);
  }
  return parts.join("\n");
}