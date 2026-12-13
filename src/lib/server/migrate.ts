import { randomUUID } from "node:crypto";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";
import type { StoreData, User } from "@/lib/types";

type LegacyStore = StoreData & { version?: number; elder?: StoreData["elder"] };

export function migrateStore(raw: unknown): StoreData | null {
  const d = raw as LegacyStore;
  if (!d || typeof d !== "object") return null;

  if (d.version === 3 && Array.isArray(d.elders) && Array.isArray(d.users)) {
    return normalizeV3(d);
  }

  if (d.version === 2 && Array.isArray(d.elders) && Array.isArray(d.users)) {
    const v2 = {
      ...d,
      version: 2 as const,
      familyLinks: d.familyLinks ?? [],
      invites: d.invites ?? [],
      events: d.events ?? [],
      consents: d.consents ?? [],
      whatsappWebhookSeen: d.whatsappWebhookSeen ?? [],
    };
    return migrateV2ToV3(v2);
  }

  const version = (d as { version?: number }).version;
  if (version === 1 && d.elder && Array.isArray(d.sessions)) {
    const elders = [d.elder];
    const elderUserId = randomUUID();
    const familyUserId = randomUUID();
    const users: User[] = [
      {
        id: elderUserId,
        name: d.elder.name,
        phone: DEMO_ELDER_PHONE,
        role: "elder",
        elderId: d.elder.id,
        onboardingComplete: true,
        createdAt: d.seededAt ?? new Date().toISOString(),
      },
      {
        id: familyUserId,
        name: d.elder.familyName,
        phone: DEMO_FAMILY_PHONE,
        role: "family",
        onboardingComplete: true,
        createdAt: d.seededAt ?? new Date().toISOString(),
      },
    ];
    return {
      version: 2,
      seededAt: d.seededAt,
      elders,
      users,
      familyLinks: [
        {
          id: randomUUID(),
          familyUserId,
          elderId: d.elder.id,
          createdAt: d.seededAt ?? new Date().toISOString(),
        },
      ],
      invites: [
        {
          code: "482916",
          elderId: d.elder.id,
          elderUserId,
          createdAt: d.seededAt ?? new Date().toISOString(),
        },
      ],
      sessions: d.sessions,
      messages: d.messages,
      alerts: d.alerts,
      events: d.events ?? [],
      consents: [],
    };
  }

  return null;
}

function emptyV3Fields(): Pick<
  StoreData,
  | "elderExt"
  | "clinicians"
  | "programs"
  | "callPlans"
  | "calls"
  | "callEvents"
  | "painScores"
  | "medicineAcks"
  | "voiceNotes"
  | "contextSnapshots"
  | "moodSignals"
  | "memoryChecks"
  | "weeklySummaries"
  | "physioReports"
  | "clinicianNotes"
  | "missedCallRequests"
  | "jobs"
  | "v3Telephony"
> {
  return {
    elderExt: {},
    clinicians: [],
    programs: [],
    callPlans: [],
    calls: [],
    callEvents: [],
    painScores: [],
    medicineAcks: [],
    voiceNotes: [],
    contextSnapshots: [],
    moodSignals: [],
    memoryChecks: [],
    weeklySummaries: [],
    physioReports: [],
    clinicianNotes: [],
    missedCallRequests: [],
    jobs: [],
    v3Telephony: {
      flowByCallId: {},
      callSidToCallId: {},
      pendingGather: {},
      schedules: [],
      missedCallsToday: {},
    },
  };
}

function normalizeV3(d: StoreData): StoreData {
  return {
    ...d,
    version: 3,
    ...emptyV3Fields(),
    elderExt: d.elderExt ?? {},
    clinicians: d.clinicians ?? [],
    programs: d.programs ?? [],
    callPlans: d.callPlans ?? [],
    calls: d.calls ?? [],
    callEvents: d.callEvents ?? [],
    painScores: d.painScores ?? [],
    medicineAcks: d.medicineAcks ?? [],
    voiceNotes: d.voiceNotes ?? [],
    contextSnapshots: d.contextSnapshots ?? [],
    moodSignals: d.moodSignals ?? [],
    memoryChecks: d.memoryChecks ?? [],
    weeklySummaries: d.weeklySummaries ?? [],
    physioReports: d.physioReports ?? [],
    clinicianNotes: d.clinicianNotes ?? [],
    missedCallRequests: d.missedCallRequests ?? [],
    jobs: d.jobs ?? [],
    v3Telephony: d.v3Telephony ?? {
      flowByCallId: {},
      callSidToCallId: {},
      pendingGather: {},
      schedules: [],
      missedCallsToday: {},
    },
  };
}

function migrateV2ToV3(d: StoreData): StoreData {
  return { ...d, version: 3, ...emptyV3Fields() };
}