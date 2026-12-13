import type { VideoLang } from "@/v4/contracts";
import { isLegacyNameClip } from "@/v4/video/legacy-clips";

export type SubtitleTri = { en: string; hi: string; pa: string };

export type VideoStep =
  | { kind: "clip"; promptId: string; subtitles: SubtitleTri }
  | { kind: "breath_rep"; reps: number; holdSeconds: number; subtitles: SubtitleTri }
  | { kind: "silence"; seconds: number; subtitles: SubtitleTri };

export function clipLocale(lang: VideoLang): "hi" | "pa" | "en-IN" {
  if (lang === "pa") return "pa";
  if (lang === "en") return "en-IN";
  return "hi";
}

export function clipUrl(lang: VideoLang, promptId: string): string {
  return `/clips/${clipLocale(lang)}/${promptId}.mp3`;
}

const intro: SubtitleTri = {
  en: "Papa ji, I'm Sahara on a video call with Dr. Neha Mehta's plan. Move gently. Press 9 any time to stop.",
  hi: "पापा जी, मैं सहारा हूँ — डॉ. नेहा मेहता के प्लान पर वीडियो कॉल। धीरे चलिए। रुकना हो तो 9 दबाइए।",
  pa: "ਪਾਪਾ ਜੀ, ਮੈਂ ਸਹਾਰਾ ਹਾਂ — ਡਾ. ਨੇਹਾ ਮਹਿਤਾ ਦੇ ਪਲਾਨ ਨਾਲ ਵੀਡੀਓ ਕਾਲ। ਹੌਲੀ ਚੱਲੋ। ਰੁਕਣਾ ਹੋਵੇ ਤਾਂ 9 ਦਬਾਓ।",
};

const sit: SubtitleTri = {
  en: "Sit comfortably on a chair. Press 9 any time to stop.",
  hi: "कुर्सी पर आराम से बैठिए। रुकना हो तो कभी भी 9 दबाइए।",
  pa: "ਕੁਰਸੀ 'ਤੇ ਆਰਾਮ ਨਾਲ ਬੈਠੋ। ਰੁਕਣਾ ਹੋਵੇ ਤਾਂ ਕਦੇ ਵੀ 9 ਦਬਾਓ।",
};

const move: SubtitleTri = {
  en: "Slowly press your knee down and hold for five seconds.",
  hi: "धीरे से घुटना नीचे दबाइए… पाँच सेकंड रोकिए।",
  pa: "ਹੌਲੀ ਹੌਲੀ ਗੋਡਾ ਹੇਠਾਂ ਦਬਾਓ… ਪੰਜ ਸਕਿੰਟ ਰੋਕੋ।",
};

const relax: SubtitleTri = {
  en: "And relax. Breathe in… breathe out.",
  hi: "और ढीला छोड़िए। अंदर साँस… बाहर साँस।",
  pa: "ਤੇ ਢਿੱਲਾ ਛੱਡੋ। ਅੰਦਰ ਸਾਹ… ਬਾਹਰ ਸਾਹ।",
};

const calm: SubtitleTri = {
  en: "We'll check on you in 30 seconds. Rest your hands on your lap.",
  hi: "30 सेकंड में आपका हाल पूछेंगे। हाथ मुड़ी पर रखिए।",
  pa: "30 ਸਕਿੰਟ ਵਿੱਚ ਤੁਹਾਡਾ ਹਾਲ ਪੁੱਛਾਂਗੇ। ਹੱਥ ਮੁੱਦੀ 'ਤੇ ਰੱਖੋ।",
};

/** Demo companion steps — only clips without legacyName audio (see legacy-clips). */
export const VIDEO_DEMO_STEPS: VideoStep[] = [
  {
    kind: "clip",
    promptId: "disclosure.short",
    subtitles: {
      en: "I'm Sahara — a computer voice, not a doctor. Words are written down; voice isn't saved.",
      hi: "मैं सहारा हूँ — कंप्यूटर आवाज़, डॉक्टर नहीं। बात लिखी जाती है; आवाज़ सेव नहीं होती।",
      pa: "ਮੈਂ ਸਹਾਰਾ ਹਾਂ — ਕੰਪਿਊਟਰ ਆਵਾਜ਼, ਡਾਕਟਰ ਨਹੀਂ। ਗੱਲ ਲਿਖੀ ਜਾਂਦੀ ਹੈ; ਆਵਾਜ਼ ਸेव ਨਹੀਂ ਹੁੰਦੀ।",
    },
  },
  {
    kind: "clip",
    promptId: "exercise.intro",
    subtitles: {
      en: "First exercise: seated leg lifts with Papa ji's chair support.",
      hi: "पहली कसरत: कुर्सी पर पैर उछालना।",
      pa: "ਪਹਿਲੀ ਕਸਰਤ: ਕੁਰਸੀ 'ਤੇ ਲੱਤ ਚੁੱਕਣਾ।",
    },
  },
  { kind: "clip", promptId: "exercise.count_reps", subtitles: intro },
  { kind: "clip", promptId: "response.slow_pace", subtitles: sit },
  { kind: "breath_rep", reps: 4, holdSeconds: 5, subtitles: move },
  { kind: "clip", promptId: "response.great", subtitles: relax },
  { kind: "silence", seconds: 30, subtitles: calm },
];

export function safeClipPromptId(promptId: string): string | null {
  if (isLegacyNameClip(promptId)) return null;
  if (promptId.startsWith("v3.")) return null;
  return promptId;
}

export function resolveStepClip(step: Extract<VideoStep, { kind: "clip" }>): string | null {
  return safeClipPromptId(step.promptId);
}