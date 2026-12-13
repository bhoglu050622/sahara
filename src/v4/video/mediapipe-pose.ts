import { CAMERA_PRIVACY_LABEL } from "@/v4/contracts";
import { createArmRaiseRepCounter, type PoseLandmark } from "@/v4/video/arm-raise-rep";

export { CAMERA_PRIVACY_LABEL };
export { createArmRaiseRepCounter, type ArmRaiseRepCounter, type PoseLandmark } from "@/v4/video/arm-raise-rep";

export type PostureCue = "ok" | "sit_taller" | "move_slower" | "unavailable";

// Shared with public/app/telemetry-store.mjs (Under the Hood drawer on /app).
const POSE_FPS_STORAGE_KEY = "sahara-v4-pose-fps";
const TELEMETRY_CHANNEL = "sahara-v4-telemetry";

function publishPoseFps(fps: number, channel: BroadcastChannel | null) {
  try {
    localStorage.setItem(POSE_FPS_STORAGE_KEY, String(fps));
  } catch {
    /* storage unavailable */
  }
  try {
    // Pose runs fully on-device: no video frames are ever uploaded.
    channel?.postMessage({ poseFps: fps, cloudVideoBytes: 0 });
  } catch {
    /* channel closed */
  }
}

export type PoseSession = {
  stop: () => void;
  lastCue: PostureCue;
  resetReps?: () => void;
};

export async function startOnDevicePose(
  videoEl: HTMLVideoElement,
  onCue: (cue: PostureCue) => void,
  onRep?: (rep: number) => void,
  onFrame?: (landmarks: PoseLandmark[]) => void,
): Promise<PoseSession | null> {
  if (typeof window === "undefined") return null;
  if (!navigator?.mediaDevices?.getUserMedia) {
    onCue("unavailable");
    return null;
  }

  let stream: MediaStream | null = null;
  let raf = 0;
  let landmarker: { detectForVideo: (v: HTMLVideoElement, t: number) => { landmarks?: unknown[][] } | undefined; close: () => void } | null =
    null;
  let lastCue: PostureCue = "ok";
  let channel: BroadcastChannel | null = null;
  try {
    channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(TELEMETRY_CHANNEL) : null;
  } catch {
    channel = null;
  }
  let frames = 0;
  let windowStart = 0;
  const repCounter = onRep ? createArmRaiseRepCounter() : null;

  try {
    const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
    const vision = await FilesetResolver.forVisionTasks("/v4-media/mediapipe/wasm");
    landmarker = await PoseLandmarker.createFromModelPath(
      vision,
      "/v4-media/mediapipe/models/pose_landmarker_lite.task",
    );

    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    videoEl.srcObject = stream;
    videoEl.muted = true;
    await videoEl.play();

    const tick = () => {
      if (!landmarker || videoEl.readyState < 2) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const now = performance.now();
      const result = landmarker.detectForVideo(videoEl, now);
      frames += 1;
      if (!windowStart) windowStart = now;
      if (now - windowStart >= 1000) {
        publishPoseFps(Math.round((frames * 1000) / (now - windowStart)), channel);
        frames = 0;
        windowStart = now;
      }
      const landmarks = result?.landmarks?.[0] as PoseLandmark[] | undefined;
      if (landmarks?.length) onFrame?.(landmarks);
      let cue: PostureCue = "ok";
      if (landmarks && landmarks.length > 11) {
        const shoulderY = ((landmarks[11]?.y ?? 0) + (landmarks[12]?.y ?? 0)) / 2;
        const hipY = ((landmarks[23]?.y ?? 0) + (landmarks[24]?.y ?? 0)) / 2;
        if (hipY - shoulderY < 0.12) cue = "sit_taller";
      }
      const newRep = repCounter?.tick(landmarks);
      if (newRep !== null && newRep !== undefined) onRep?.(newRep);
      if (cue !== lastCue) {
        lastCue = cue;
        onCue(cue);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return {
      get lastCue() {
        return lastCue;
      },
      resetReps: () => repCounter?.reset(),
      stop: () => {
        cancelAnimationFrame(raf);
        landmarker?.close();
        stream?.getTracks().forEach((t) => t.stop());
        videoEl.srcObject = null;
        channel?.close();
      },
    };
  } catch {
    channel?.close();
    landmarker?.close();
    stream?.getTracks().forEach((t) => t.stop());
    onCue("unavailable");
    return null;
  }
}