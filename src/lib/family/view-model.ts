/** Static design preview only. Never merge into an account's session or alert history. */
export const familySeed = {
  elder: { name: "Shyam Sundar Prasad", salutation: "Papa ji", age: 72, city: "Indore" },
  son: { name: "Rohit Prasad", city: "Bengaluru" },
  callTime: "07:15",
  completedAt: "07:26",
  minutes: 11,
  exercises: { done: 4, total: 4 },
  adherence: 92,
  streak: 18,
  painTrend: [
    { day: "Mon", before: "thoda", after: "kam" },
    { day: "Tue", before: "thoda", after: "kam" },
    { day: "Wed", before: "thoda", after: "thoda" },
    { day: "Thu", before: null, after: null },
    { day: "Fri", before: "thoda", after: "kam" },
    { day: "Sat", before: "thoda", after: "kam" },
    { day: "Sun", before: "thoda", after: "kam" },
  ],
  armRaises: { done: 24, goal: 20 },
  physio: { name: "Dr. Neha Mehta", program: "Week 3 · Knee & Mobility", progress: 62 },
  whatsapp: [
    { id: "wed-pause", day: "Wed", time: "07:19", kind: "safety", text: "Papa ji pressed 9, rested and chose to continue." },
    { id: "sat-note", day: "Sat", time: "07:27", kind: "update", text: "Papa ji would like the same time tomorrow, 7:15 AM." },
    { id: "sun-update", day: "Sun", time: "07:26", kind: "update", text: "Papa ji finished all 4 movements in 11 minutes. Knee pain: thoda → kam." },
    { id: "sun-reply", day: "Sun", time: "07:28", kind: "reply", text: "Thank you, Sahara. I’ll call Papa ji this evening." },
  ],
} as const;
