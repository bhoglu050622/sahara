"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { startOnDevicePose, type PoseLandmark, type PostureCue } from "@/v4/video/mediapipe-pose";

const JOINTS = [11, 12, 13, 14, 15, 16];
const BONES: [number, number][] = [
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 12],
];

export function useArmRaisePose(onRep?: (count: number) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<{ stop: () => void; resetReps?: () => void } | null>(null);
  const onRepRef = useRef(onRep);
  const [reps, setReps] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [denied, setDenied] = useState(false);
  const [cue, setCue] = useState<PostureCue | "off">("off");

  useEffect(() => {
    onRepRef.current = onRep;
  }, [onRep]);

  const setVideoNode = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
  }, []);
  const setCanvasNode = useCallback((node: HTMLCanvasElement | null) => {
    canvasRef.current = node;
  }, []);

  const draw = useCallback((landmarks: PoseLandmark[]) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const w = video.clientWidth;
    const h = video.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#2E8A5E";
    ctx.fillStyle = "#2E8A5E";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const [a, b] of BONES) {
      const A = landmarks[a];
      const B = landmarks[b];
      if (!A || !B) continue;
      ctx.beginPath();
      ctx.moveTo(A.x * w, A.y * h);
      ctx.lineTo(B.x * w, B.y * h);
      ctx.stroke();
    }
    for (const index of JOINTS) {
      const point = landmarks[index];
      if (!point) continue;
      ctx.beginPath();
      ctx.arc(point.x * w, point.y * h, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  const stop = useCallback(() => {
    sessionRef.current?.stop();
    sessionRef.current = null;
    setEnabled(false);
    setCue("off");
  }, []);

  const reset = useCallback(() => {
    sessionRef.current?.resetReps?.();
    setReps(0);
  }, []);

  const start = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return false;
    const session = await startOnDevicePose(
      video,
      (next) => {
        setCue(next);
        if (next === "unavailable") setDenied(true);
      },
      (count) => {
        setReps(count);
        onRepRef.current?.(count);
      },
      draw,
    );
    if (!session) {
      setDenied(true);
      setEnabled(false);
      return false;
    }
    sessionRef.current = session;
    setDenied(false);
    setEnabled(true);
    return true;
  }, [draw]);

  useEffect(() => () => sessionRef.current?.stop(), []);

  return { setVideoNode, setCanvasNode, reps, enabled, denied, cue, start, stop, reset };
}
