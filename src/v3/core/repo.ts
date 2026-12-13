import { readStore, updateStore } from "@/lib/server/store";
import type { StoreData } from "@/lib/types";
import type {
  CallEvent,
  CallPlan,
  CallRecordV3,
  Clinician,
  ContextSnapshot,
  ElderExt,
  MedicineAck,
  MemoryCheck,
  MoodSignal,
  PainScore,
  PhysioReport,
  Program,
  VoiceNote,
  WeeklySummary,
} from "@/v3/contracts";
import type { ClinicianNote, JobRun, MissedCallRequest } from "@/lib/types";

function ensureV3(data: StoreData): void {
  if (!data.elderExt) data.elderExt = {};
  if (!data.clinicians) data.clinicians = [];
  if (!data.programs) data.programs = [];
  if (!data.callPlans) data.callPlans = [];
  if (!data.calls) data.calls = [];
  if (!data.callEvents) data.callEvents = [];
  if (!data.painScores) data.painScores = [];
  if (!data.medicineAcks) data.medicineAcks = [];
  if (!data.voiceNotes) data.voiceNotes = [];
  if (!data.contextSnapshots) data.contextSnapshots = [];
  if (!data.moodSignals) data.moodSignals = [];
  if (!data.memoryChecks) data.memoryChecks = [];
  if (!data.weeklySummaries) data.weeklySummaries = [];
  if (!data.physioReports) data.physioReports = [];
  if (!data.clinicianNotes) data.clinicianNotes = [];
  if (!data.missedCallRequests) data.missedCallRequests = [];
  if (!data.jobs) data.jobs = [];
  if (data.version !== 3) data.version = 3;
}

export function withV3Store<T>(fn: (data: StoreData) => T): T {
  return updateStore((data) => {
    ensureV3(data);
    return fn(data);
  });
}

export function getRepo() {
  const data = readStore();
  ensureV3(data);
  return {
    data,
    elderExt: (id: string) => data.elderExt![id],
    putElderExt: (ext: ElderExt) => {
      data.elderExt![ext.elderId] = ext;
    },
    clinicians: (): Clinician[] => data.clinicians!,
    programs: (): Program[] => data.programs!,
    program: (id: string) => data.programs!.find((p) => p.id === id),
    callPlans: (): CallPlan[] => data.callPlans!,
    callPlan: (id: string) => data.callPlans!.find((p) => p.id === id),
    calls: (): CallRecordV3[] => data.calls!,
    call: (id: string) => data.calls!.find((c) => c.id === id),
    callEvents: (): CallEvent[] => data.callEvents!,
    painScores: (): PainScore[] => data.painScores!,
    medicineAcks: (): MedicineAck[] => data.medicineAcks!,
    voiceNotes: (): VoiceNote[] => data.voiceNotes!,
    contextSnapshots: (): ContextSnapshot[] => data.contextSnapshots!,
    moodSignals: (): MoodSignal[] => data.moodSignals!,
    memoryChecks: (): MemoryCheck[] => data.memoryChecks!,
    weeklySummaries: (): WeeklySummary[] => data.weeklySummaries!,
    physioReports: (): PhysioReport[] => data.physioReports!,
    clinicianNotes: (): ClinicianNote[] => data.clinicianNotes!,
    missedCallRequests: (): MissedCallRequest[] => data.missedCallRequests!,
    jobs: (): JobRun[] => data.jobs!,
    pushCall: (c: CallRecordV3) => data.calls!.push(c),
    pushCallEvent: (e: CallEvent) => {
      const list = data.callEvents!;
      list.push(e);
      const over = list.length - 5000;
      if (over > 0) list.splice(0, over);
    },
    pushJob: (j: JobRun) => {
      data.jobs!.push(j);
      const over = data.jobs!.length - 200;
      if (over > 0) data.jobs!.splice(0, over);
    },
  };
}

export type V3Repo = ReturnType<typeof getRepo>;