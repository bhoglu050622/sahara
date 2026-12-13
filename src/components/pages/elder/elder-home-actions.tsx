"use client";

import Link from "next/link";
import { Phone, Video } from "lucide-react";
import { StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { cn } from "@/lib/utils";

type PickFn = (en: string, hi: string) => string;

const focus =
  "focus-visible:outline-none focus-visible:shadow-focus motion-safe:active:scale-[0.98] transition-transform";

type Props = {
  pick: PickFn;
  doneToday: boolean;
  stoppedToday: boolean;
};

export function ElderHomeActions({ pick, doneToday, stoppedToday }: Props) {
  const primaryLabel = doneToday
    ? pick("Exercise again", "फिर से कसरत करें")
    : pick("Start today's exercises", "आज की कसरत शुरू करें");

  if (stoppedToday) {
    return (
      <StaggerList className="space-y-4">
        <StaggerItem>
          <Link
            href="/elder/sos"
            data-testid="elder-sos-link"
            className={cn(
              "flex min-h-[4.5rem] w-full min-w-0 items-center justify-center rounded-btn border-2 border-laal bg-laal px-5 text-center text-elder font-bold text-white",
              "hover:bg-laal-dark",
              focus,
            )}
          >
            {pick("Not feeling well? Call 112", "तबीयत ठीक नहीं? 112 पर कॉल करें")}
          </Link>
        </StaggerItem>
      </StaggerList>
    );
  }

  return (
    <StaggerList className="space-y-4">
      <StaggerItem>
        <Link
          href="/elder/session?start=1"
          data-testid="elder-primary-action"
          className={cn(
            "flex min-h-16 w-full min-w-0 items-center justify-center gap-3 rounded-btn bg-terracotta px-5 text-elder font-bold text-white shadow-warm",
            "hover:bg-terracotta-dark",
            focus,
          )}
        >
          <Phone className="size-7 shrink-0" aria-hidden strokeWidth={2.25} />
          <span>{primaryLabel}</span>
        </Link>
      </StaggerItem>
      <StaggerItem>
        <Link
          href="/app/video-call"
          className={cn(
            "flex min-h-16 w-full min-w-0 items-center justify-center gap-3 rounded-btn border border-rule bg-sheet px-5 text-elder font-bold text-ink shadow-[0_1px_0_rgb(28_24_19/0.04)]",
            "hover:border-terracotta/35 hover:bg-paper-2",
            focus,
          )}
        >
          <Video className="size-7 shrink-0 text-terracotta" aria-hidden strokeWidth={2.25} />
          <span>{pick("Exercise with video", "वीडियो के साथ करें")}</span>
        </Link>
      </StaggerItem>
      <StaggerItem>
        <Link
          href="/elder/sos"
          data-testid="elder-sos-link"
          className={cn(
            "flex min-h-16 w-full min-w-0 items-center justify-center rounded-btn border-2 border-laal bg-sheet px-5 text-center text-elder font-bold text-laal-dark",
            "hover:bg-laal-50",
            focus,
          )}
        >
          {pick("Not feeling well? Call 112", "तबीयत ठीक नहीं? 112 पर कॉल करें")}
        </Link>
      </StaggerItem>
    </StaggerList>
  );
}