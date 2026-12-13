import { randomUUID } from "node:crypto";
import type { ConsentPurpose, ConsentRecord, StoreData } from "@/lib/types";

export const CONSENT_SCRIPT_VERSION = "v1";

export const DEFAULT_CONSENT_PURPOSES: ConsentPurpose[] = [
  "exercise_guidance",
  "family_summaries",
  "safety_alerts",
];

function forElder(elderId: string, records: ConsentRecord[]): ConsentRecord[] {
  return records.filter((r) => r.elderId === elderId).sort((a, b) => b.at.localeCompare(a.at));
}

/** Latest ledger row for the elder, if it is an active agreement. */
export function activeConsent(elderId: string, records: ConsentRecord[] = []): ConsentRecord | null {
  const list = forElder(elderId, records);
  if (list.length === 0) return null;
  const latest = list[0]!;
  if (latest.revokedAt || latest.declined || latest.purposes.length === 0) return null;
  return latest;
}

export function hasDeclinedConsent(elderId: string, records: ConsentRecord[] = []): boolean {
  if (activeConsent(elderId, records)) return false;
  const latest = forElder(elderId, records)[0];
  return !!latest?.declined;
}

export function isConsentRevoked(elderId: string, records: ConsentRecord[] = []): boolean {
  if (activeConsent(elderId, records)) return false;
  const latest = forElder(elderId, records)[0];
  return !!latest?.revokedAt;
}

/** Scheduled outbound calls only when the elder has an active ledger agreement. */
export function canPlaceScheduledCall(elderId: string, records: ConsentRecord[] = []): boolean {
  return !!activeConsent(elderId, records);
}

/** Manual / browser calls allowed until the elder has declined or revoked. */
export function canPlaceManualCall(elderId: string, records: ConsentRecord[] = []): boolean {
  if (activeConsent(elderId, records)) return true;
  if (hasDeclinedConsent(elderId, records)) return false;
  if (isConsentRevoked(elderId, records)) return false;
  return true;
}

export interface RecordConsentInput {
  elderId: string;
  locale: string;
  method: ConsentRecord["method"];
  evidence: string[];
  routineSummaries?: boolean;
  purposes?: ConsentPurpose[];
}

export function recordConsentGrant(data: StoreData, input: RecordConsentInput): ConsentRecord {
  const row: ConsentRecord = {
    id: randomUUID(),
    elderId: input.elderId,
    purposes: input.purposes ?? DEFAULT_CONSENT_PURPOSES,
    routineSummaries: input.routineSummaries !== false,
    locale: input.locale,
    scriptVersion: CONSENT_SCRIPT_VERSION,
    at: new Date().toISOString(),
    method: input.method,
    evidence: input.evidence.slice(0, 20),
  };
  if (!data.consents) data.consents = [];
  data.consents.push(row);
  return row;
}

export function recordConsentDeclined(data: StoreData, input: Omit<RecordConsentInput, "purposes" | "routineSummaries">): ConsentRecord {
  const row: ConsentRecord = {
    id: randomUUID(),
    elderId: input.elderId,
    purposes: [],
    routineSummaries: true,
    locale: input.locale,
    scriptVersion: CONSENT_SCRIPT_VERSION,
    at: new Date().toISOString(),
    method: input.method,
    evidence: input.evidence.slice(0, 20),
    declined: true,
  };
  if (!data.consents) data.consents = [];
  data.consents.push(row);
  return row;
}

export function recordConsentRevoked(data: StoreData, input: Omit<RecordConsentInput, "purposes" | "routineSummaries">): ConsentRecord {
  const prev = activeConsent(input.elderId, data.consents ?? []);
  const row: ConsentRecord = {
    id: randomUUID(),
    elderId: input.elderId,
    purposes: prev?.purposes ?? [],
    routineSummaries: prev?.routineSummaries ?? true,
    locale: input.locale,
    scriptVersion: CONSENT_SCRIPT_VERSION,
    at: new Date().toISOString(),
    method: input.method,
    evidence: input.evidence.slice(0, 20),
    revokedAt: new Date().toISOString(),
  };
  if (!data.consents) data.consents = [];
  data.consents.push(row);
  return row;
}