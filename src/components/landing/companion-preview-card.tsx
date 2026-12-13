"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { V4_MEDIA } from "@/v4/contracts";
import { cn } from "@/lib/utils";

export function CompanionPreviewCard({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setInView(e?.isIntersecting ?? false), { threshold: 0.25 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !ready) return;
    if (inView) void v.play().catch(() => {});
    else v.pause();
  }, [inView, ready]);

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <p className="font-mono text-caption font-semibold text-ink-3">Video companion</p>
      <h3 className="mt-1 font-display text-title font-semibold">Live pose check on device</h3>
      <div ref={ref} className="relative mt-4 flex-1 overflow-hidden rounded-xl border border-rule bg-ink">
        <video
          ref={videoRef}
          className="aspect-video h-full w-full object-cover"
          src={V4_MEDIA.companionIdle.src}
          poster={V4_MEDIA.companionIdle.poster}
          muted
          playsInline
          loop
          preload="none"
          onLoadedData={() => setReady(true)}
          aria-label="Sahara video companion idle preview"
        />
        <span className="absolute left-3 top-3 rounded-full border border-white/30 bg-sheet/90 px-3 py-1 text-caption font-semibold text-ink backdrop-blur-sm">
          On-device MediaPipe Pose · 0 cloud bytes
        </span>
      </div>
      <Link
        href="/app/video-call"
        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md border border-neem-700/30 bg-neem-700/10 px-4 text-small font-semibold text-neem-900 hover:bg-neem-700/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neem-700"
      >
        Open video companion
      </Link>
    </div>
  );
}