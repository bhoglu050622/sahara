import "server-only";
import { getProviderConfig } from "@/v4/runtime/providers";
import {
  AnalyzedCarePlanSchema,
  DEFAULT_WHATSAPP_SCHEDULE,
  type AnalyzedCarePlan,
} from "./types";

export const REPORT_GEMINI_MODEL = "gemini-2.5-flash";

export const SAMPLE_CLINICAL_REPORT = {
  title: "Dr. Neha Mehta's Week-3 Knee & Mobility Report",
  fileName: "Dr_Neha_Mehta_Week3_Knee_Mobility_Report.txt",
  notes: [
    "CLINICAL PHYSIOTHERAPY PROGRESS NOTE — WEEK 3 POST-TKR (RIGHT KNEE)",
    "Clinician: Dr. Neha Mehta, MPT Ortho · Indore Ortho & Mobility Clinic",
    "Member: Shyam Sundar Prasad (Papa ji), 72M, Indore",
    "Family Contact: Rohit Prasad (Son, Bengaluru)",
    "",
    "Current Status:",
    "- Week 3 post Right Total Knee Replacement (TKR) / bilateral knee osteoarthritis recovery.",
    "- Active right knee flexion improved to 95° (up from 80° in Week 2); extension lag < 5°.",
    "- Mild evening stiffness after sitting > 45 minutes; zero resting swelling or fever.",
    "- Walks indoors with single-point cane; steady balance on flat flooring.",
    "",
    "Precautions & Stop-9 Guardrails:",
    "- Seated-only exercises unless family supervision is present; strictly avoid deep squats, cross-legged floor sitting, or sudden pivoting.",
    "- Stop immediately (<50ms Stop-9 guardrail) on sharp stabbing knee pain (>4/10), sudden swelling, dizziness, or shortness of breath.",
    "- Never force knee bend past comfortable stretch; keep 3-second hold gentle.",
    "",
    "Daily Home Routine (Morning 8:00 AM IST & Evening 5:30 PM IST):",
    "1. Seated Knee Extensions — 8 reps × 2 sets, slow 3-second lift, 2-second hold, gentle lower.",
    "2. Ankle Pumps & Circles — 10 reps × 2 sets, smooth rhythm for circulation.",
    "3. Gentle Seated Heel Slides — 8 reps × 2 sets, slide foot back to comfortable stretch only.",
    "4. Seated Overhead Arm Raises — 8 reps × 1 set, slow breath-synced posture reset.",
    "",
    "Family & Follow-Up Cadence:",
    "- Daily post-session WhatsApp update to Rohit Prasad (Bengaluru).",
    "- Weekly AI summary every Sunday 7:00 PM IST for Rohit and Dr. Neha Mehta ahead of Monday clinic review.",
  ].join("\n"),
} as const;

export interface AnalyzeReportInput {
  notes?: string;
  fileName?: string;
  mimeType?: string;
  fileBase64?: string;
  useSample?: boolean;
}

export interface AnalyzeReportResult {
  plan: AnalyzedCarePlan;
  source: "gemini" | "fallback";
  analyzedAt: string;
}

export interface AnalyzeDeps {
  apiKey?: string | null;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export function fallbackCarePlan(input: Pick<AnalyzeReportInput, "notes" | "fileName"> = {}): AnalyzedCarePlan {
  const lower = `${input.fileName ?? ""} ${input.notes ?? ""}`.toLowerCase();
  const isHip = /\bhip\b/.test(lower);
  const isBack = /\b(back|lumbar|spine)\b/.test(lower);

  if (isHip) {
    return {
      reportTitle: "Week-3 Hip Mobility & Balance Care Plan",
      clinicianName: "Dr. Neha Mehta, MPT Ortho",
      patientSummary:
        "Shyam Sundar Prasad (Papa ji, 72, Indore) — Week 3 post-hip recovery. Seated-first mobility with gentle circulation and upright posture cues; steady daily rhythm with family updates to Rohit in Bengaluru.",
      precautions: [
        "Strictly avoid crossing legs, low chairs, or bending hip past 90°.",
        "Halt immediately via Sahara's <50ms Stop-9 guardrail on sharp groin/hip pain, dizziness, or breathlessness.",
        "Perform all movements seated on a firm, armrest chair with feet flat.",
        "Notify Rohit Prasad immediately if pain crosses 4/10 or swelling increases.",
      ],
      exercises: [
        {
          name: "Seated Ankle Pumps",
          reps: 10,
          sets: 2,
          pacing: "Slow 2-second flex and point",
          cue: "Keep back supported and move ankles gently up and down.",
          cueHi: "कमर सीधी रखें और धीरे-धीरे पंजे ऊपर-नीचे चलाएं।",
        },
        {
          name: "Seated Knee Extensions",
          reps: 8,
          sets: 2,
          pacing: "3-second lift, 2-second hold, slow lower",
          cue: "Straighten one leg smoothly without leaning backward.",
          cueHi: "एक पैर आराम से सीधा करें और दो सेकंड रुकें।",
        },
        {
          name: "Gentle Seated Heel Slides",
          reps: 8,
          sets: 2,
          pacing: "Smooth glide within comfortable range",
          cue: "Slide your heel gently along the floor; stop before any pull.",
          cueHi: "एड़ी को ज़मीन पर हल्के से पीछे खिसकाएं, ज़ोर न लगाएं।",
        },
        {
          name: "Seated Arm Raises & Breath",
          reps: 8,
          sets: 1,
          pacing: "Inhale up, exhale down slowly",
          cue: "Lift both arms comfortably with a calm, steady breath.",
          cueHi: "सांस लेते हुए दोनों हाथ आराम से ऊपर उठाएं।",
        },
      ],
      callSchedule: [
        { id: "morning", label: "Morning Check-in", time: "08:00", enabled: true, channel: "voice_call" },
        { id: "evening", label: "Evening Mobility", time: "17:30", enabled: true, channel: "voice_call" },
      ],
      whatsappSchedule: { ...DEFAULT_WHATSAPP_SCHEDULE },
    };
  }

  if (isBack) {
    return {
      reportTitle: "Week-3 Gentle Spine & Posture Care Plan",
      clinicianName: "Dr. Neha Mehta, MPT Ortho",
      patientSummary:
        "Shyam Sundar Prasad (Papa ji, 72, Indore) — Week 3 lumbar comfort & gentle mobility routine. Focuses on supported seated posture, breath-paced shoulder rolls, and low-strain leg circulation.",
      precautions: [
        "Avoid forward bending from the waist, twisting under load, or sudden standing.",
        "Halt immediately via Sahara's <50ms Stop-9 guardrail on radiating leg pain, numbness, or dizziness.",
        "Keep a small cushion behind the lower back during every seated session.",
        "Alert Rohit Prasad on WhatsApp if stiffness worsens across two consecutive days.",
      ],
      exercises: [
        {
          name: "Seated Posture & Pelvic Tilt",
          reps: 8,
          sets: 2,
          pacing: "Slow 4-second breath cycle",
          cue: "Sit tall, gently flatten lower back against the chair, then relax.",
          cueHi: "सीधे बैठें, कमर को कुर्सी से हल्का सटाएं और आराम दें।",
        },
        {
          name: "Seated Shoulder Rolls",
          reps: 8,
          sets: 2,
          pacing: "Unhurried circular motion",
          cue: "Roll shoulders back and down to release upper-back tension.",
          cueHi: "कंधों को धीरे-धीरे पीछे की ओर घुमाएं।",
        },
        {
          name: "Seated Knee Extensions",
          reps: 8,
          sets: 2,
          pacing: "3-second lift, gentle lower",
          cue: "Keep spine neutral while straightening one knee at a time.",
          cueHi: "कमर सीधी रखकर एक-एक पैर धीरे से सीधा करें।",
        },
        {
          name: "Ankle Pumps & Deep Breathing",
          reps: 10,
          sets: 1,
          pacing: "Calm 3-second rhythm",
          cue: "Pump both ankles while breathing slowly through the nose.",
          cueHi: "गहरी सांस के साथ दोनों पंजे आराम से चलाएं।",
        },
      ],
      callSchedule: [
        { id: "morning", label: "Morning Check-in", time: "08:00", enabled: true, channel: "voice_call" },
        { id: "evening", label: "Evening Mobility", time: "17:30", enabled: true, channel: "voice_call" },
      ],
      whatsappSchedule: { ...DEFAULT_WHATSAPP_SCHEDULE },
    };
  }

  return {
    reportTitle: "Week-3 Knee & Mobility Care Plan",
    clinicianName: "Dr. Neha Mehta, MPT Ortho",
    patientSummary:
      "Shyam Sundar Prasad (Papa ji, 72, Indore) — Week 3 post-TKR right knee & bilateral knee osteoarthritis recovery. Right knee flexion reached 95° with mild evening stiffness; cleared for twice-daily seated mobility with gentle pacing.",
    precautions: [
      "Seated-only routine on a firm chair; strictly avoid deep squats, floor sitting, or sudden pivoting.",
      "Trigger Sahara's <50ms Stop-9 safety guardrail immediately on sharp knee pain (>4/10), dizziness, or breathlessness.",
      "Never force knee flexion past a gentle stretch; stop if warmth or new swelling appears.",
      "Escalate immediately to Rohit Prasad (Bengaluru) and Dr. Neha Mehta if Stop-9 or high pain occurs.",
    ],
    exercises: [
      {
        name: "Seated Knee Extensions",
        reps: 8,
        sets: 2,
        pacing: "3-second lift · 2-second hold · slow lower",
        cue: "Sit tall and straighten your right knee smoothly without locking hard.",
        cueHi: "पापा जी, आराम से दायाँ पैर सीधा करें, दो सेकंड रुकें, फिर धीरे नीचे रखें।",
      },
      {
        name: "Ankle Pumps & Circles",
        reps: 10,
        sets: 2,
        pacing: "Smooth 2-second rhythm",
        cue: "Point toes gently away and pull back toward your shin for circulation.",
        cueHi: "पंजे आगे-पीछे धीरे-धीरे चलाएं, इससे पैरों में आराम रहेगा।",
      },
      {
        name: "Gentle Seated Heel Slides",
        reps: 8,
        sets: 2,
        pacing: "Unhurried glide · stop at mild stretch",
        cue: "Slide your heel softly under the chair only as far as feels comfortable.",
        cueHi: "एड़ी को हल्के से कुर्सी के नीचे खिसकाएं, ज़रा भी ज़ोर न लगाएं।",
      },
      {
        name: "Seated Overhead Arm Raises",
        reps: 8,
        sets: 1,
        pacing: "Breath-synced · 3 seconds up, 3 seconds down",
        cue: "Breathe in as both arms rise gently; lower calmly on the exhale.",
        cueHi: "सांस लेते हुए दोनों हाथ ऊपर उठाएं और आराम से नीचे लाएं।",
      },
    ],
    callSchedule: [
      { id: "morning", label: "Morning Check-in", time: "08:00", enabled: true, channel: "voice_call" },
      { id: "evening", label: "Evening Mobility", time: "17:30", enabled: true, channel: "voice_call" },
    ],
    whatsappSchedule: { ...DEFAULT_WHATSAPP_SCHEDULE },
  };
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match ? match[1].trim() : trimmed;
}

function buildAnalysisPrompt(notes: string, fileName?: string): string {
  return [
    "You are Sahara, a warm elder-care physiotherapy companion coordinator in India.",
    "Analyze the attached medical/physiotherapy report (image, PDF, or clinical notes) and return STRICT JSON matching this exact schema — no markdown, no extra prose:",
    "{",
    '  "reportTitle": string (e.g. "Week-3 Knee & Mobility Care Plan"),',
    '  "clinicianName": string (default "Dr. Neha Mehta, MPT Ortho" if not named in report),',
    '  "patientSummary": string (2-3 warm, clear sentences summarizing stage, mobility status, and daily goal for Papa ji / Shyam Sundar Prasad, 72, Indore),',
    '  "precautions": string[] (3-5 clear red flags & movements to avoid, explicitly tying pain/dizziness to Sahara\'s <50ms Stop-9 safety guardrail),',
    '  "exercises": [{ "name": string, "reps": number, "sets": number, "pacing": string, "cue": string (gentle English cue), "cueHi": string (gentle Hindi Devanagari cue) }] (3-5 safe daily movements),',
    '  "callSchedule": [{ "id": "morning"|"evening", "label": string, "time": "HH:MM" (24h IST, e.g. "08:00" and "17:30"), "enabled": boolean, "channel": "voice_call"|"video_call" }],',
    '  "whatsappSchedule": { "postSessionUpdate": true, "weeklySummaryEnabled": true, "weeklySummaryDay": "Sunday", "weeklySummaryTime": "19:00", "includePhysio": true, "preferredLanguage": "hinglish" }',
    "}",
    "Important rules:",
    "- Never prescribe medications or make medical conclusions; focus strictly on safe guided home mobility, gentle pacing, and safety guardrails.",
    "- Keep cues warm, respectful, and elder-friendly.",
    fileName ? `Source file: ${fileName}` : "",
    notes ? `Clinical notes:\n${notes.slice(0, 8000)}` : "Analyze the attached report file.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function analyzeReportWithGemini(
  input: AnalyzeReportInput,
  deps: AnalyzeDeps = {},
): Promise<AnalyzeReportResult> {
  const analyzedAt = new Date().toISOString();
  const effectiveNotes = input.useSample
    ? SAMPLE_CLINICAL_REPORT.notes
    : (input.notes ?? "").trim();
  const effectiveFileName = input.useSample
    ? SAMPLE_CLINICAL_REPORT.fileName
    : input.fileName;

  const apiKey =
    deps.apiKey === undefined
      ? (await getProviderConfig("gemini"))?.apiKey ?? process.env.GEMINI_API_KEY?.trim() ?? null
      : deps.apiKey;

  if (!apiKey) {
    return {
      plan: fallbackCarePlan({ notes: effectiveNotes, fileName: effectiveFileName }),
      source: "fallback",
      analyzedAt,
    };
  }

  const parts: Array<Record<string, unknown>> = [
    { text: buildAnalysisPrompt(effectiveNotes, effectiveFileName) },
  ];

  if (!input.useSample && input.fileBase64 && input.mimeType) {
    parts.push({
      inlineData: {
        mimeType: input.mimeType,
        data: input.fileBase64,
      },
    });
  }

  try {
    const res = await (deps.fetch ?? fetch)(
      `https://generativelanguage.googleapis.com/v1beta/models/${REPORT_GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: AbortSignal.timeout(deps.timeoutMs ?? 15_000),
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 1600,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    if (!res.ok) throw new Error(`gemini_http_${res.status}`);

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText =
      json.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() ?? "";

    if (!rawText) throw new Error("gemini_empty");

    const parsedJson = JSON.parse(stripJsonFences(rawText));
    const validated = AnalyzedCarePlanSchema.safeParse(parsedJson);
    if (!validated.success) throw new Error("gemini_schema_mismatch");

    return {
      plan: validated.data,
      source: "gemini",
      analyzedAt,
    };
  } catch {
    return {
      plan: fallbackCarePlan({ notes: effectiveNotes, fileName: effectiveFileName }),
      source: "fallback",
      analyzedAt,
    };
  }
}
