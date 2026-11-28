import type { Metadata } from "next";
import { SetupForm } from "@/components/setup-form";

export const metadata: Metadata = { title: "Family setup · परिवार सेटअप — Sahara" };

export default function SetupPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Family setup · परिवार सेटअप</h1>
        <p className="text-muted-foreground">Two minutes, once. Sahara takes care of the daily calls after this.</p>
      </div>
      <SetupForm />
    </div>
  );
}
