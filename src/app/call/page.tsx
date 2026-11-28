import type { Metadata } from "next";
import { CallScreen } from "@/components/call/call-screen";

export const metadata: Metadata = { title: "Call · कॉल — Sahara" };

export default function CallPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Morning call · सुबह की कॉल</h1>
        <p className="text-muted-foreground">
          This browser plays the phone: Sahara speaks Hindi aloud and listens in hi-IN. No keys needed.
        </p>
      </div>
      <CallScreen />
    </div>
  );
}
