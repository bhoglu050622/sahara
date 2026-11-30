import { randomUUID } from "node:crypto";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";
import type { StoreData, User } from "@/lib/types";

type LegacyStore = StoreData & { version?: number; elder?: StoreData["elder"] };

export function migrateStore(raw: unknown): StoreData | null {
  const d = raw as LegacyStore;
  if (!d || typeof d !== "object") return null;

  if (d.version === 2 && Array.isArray(d.elders) && Array.isArray(d.users)) {
    return {
      ...d,
      version: 2,
      familyLinks: d.familyLinks ?? [],
      invites: d.invites ?? [],
      events: d.events ?? [],
    };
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
    };
  }

  return null;
}