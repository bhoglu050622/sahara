export type WaMessageKind = "update" | "safety" | "reply";

export type ThreadMessage = {
  id: string;
  dayKey: string;
  dayLabel: string;
  time: string;
  kind: WaMessageKind;
  /** true = from Sahara (incoming), false = Rohit (outgoing) */
  inbound: boolean;
  text: string;
  devanagari?: string;
  status?: "sent" | "failed" | "pending";
};

export const MASKED_WHATSAPP = "+91 ••••• ••321";

export const QUICK_REPLIES = [
  "Main shaam ko call karunga",
  "Thank you Sahara",
  "Please ask about his knee",
] as const;

/** Chronological thread for preview when live messages are unavailable. */
export const SEED_THREAD: ThreadMessage[] = [
  {
    id: "mon-update",
    dayKey: "mon",
    dayLabel: "Monday",
    time: "Mon 7:28",
    kind: "update",
    inbound: true,
    text: "Namaste Rohit — Papa ji finished his Week-3 Knee routine. 11 min, 4/4 movements. Knee: thoda → kam.",
    devanagari: "नमस्ते रोहित — पापा जी ने वीक-3 पूरा किया।",
  },
  {
    id: "mon-reply",
    dayKey: "mon",
    dayLabel: "Monday",
    time: "Mon 8:02",
    kind: "reply",
    inbound: false,
    text: "Thank you Sahara ❤️ Tell him I called later.",
  },
  {
    id: "wed-pause",
    dayKey: "wed",
    dayLabel: "Wednesday",
    time: "Wed 7:19",
    kind: "safety",
    inbound: true,
    text: "Papa ji pressed 9 at Rep 3 — Sahara paused in 212 ms, he said he was fine and continued.",
    devanagari: "पापा जी ने 9 दबाया — 212 ms में रुक गई।",
  },
  {
    id: "sat-note",
    dayKey: "sat",
    dayLabel: "Saturday",
    time: "Sat 7:27",
    kind: "update",
    inbound: true,
    text: "Papa ji would like the same time tomorrow, 7:15 AM.",
    devanagari: "पापा जी कल भी 7:15 बजे चाहते हैं।",
  },
  {
    id: "sun-update",
    dayKey: "sun",
    dayLabel: "Today",
    time: "Today 7:26",
    kind: "update",
    inbound: true,
    text: "Sunday done. Papa ji smiled through seated marches. Streak: 18 mornings. Arm raises via video: 24.",
    devanagari: "आज 4/4 पूरे — घुटने का दर्द थोड़ा से कम।",
  },
  {
    id: "sun-reply",
    dayKey: "sun",
    dayLabel: "Today",
    time: "Today 7:28",
    kind: "reply",
    inbound: false,
    text: "Thank you, Sahara. I'll call Papa ji this evening.",
  },
  {
    id: "failed-out",
    dayKey: "sun",
    dayLabel: "Today",
    time: "Today 7:29",
    kind: "reply",
    inbound: false,
    text: "Please ask Papa ji about his knee after lunch.",
    status: "failed",
  },
];