import type { Metadata } from "next";
import { VideoCallClient } from "@/v4/video/video-call-client";

export const metadata: Metadata = {
  title: "Video companion",
  description:
    "A calm video session for Papa ji with Sahara, Dr. Neha Mehta's Week-3 Knee & Mobility routine, and an instant STOP · 9 button.",
};

export default function VideoCallPage() {
  return <VideoCallClient />;
}