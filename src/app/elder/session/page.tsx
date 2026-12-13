"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GuidedSession } from "@/components/elder/guided-session";
import type { CallScreenMode } from "@/components/call/call-screen";
import type { DemoRung } from "@/lib/demo-rung";

function modeFromParam(modeParam: string | null): CallScreenMode | null {
  if (modeParam === "gateway") return "gateway";
  if (modeParam === "monitor") return "monitor";
  if (modeParam === "local") return "local";
  return null;
}

export default function ElderSessionPage() {
  const search = useSearchParams();
  const modeParam = search.get("mode");
  const explicitMode = modeFromParam(modeParam);
  const [l1Auto, setL1Auto] = useState(false);

  useEffect(() => {
    if (explicitMode !== null) return;
    let cancelled = false;
    fetch("/api/health?deep=1")
      .then((r) => r.json() as Promise<{ suggestedRung?: DemoRung }>)
      .then((data) => {
        if (cancelled) return;
        setL1Auto(data.suggestedRung === 1);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [explicitMode]);

  const mode: CallScreenMode = explicitMode ?? (l1Auto ? "gateway" : "local");

  return <GuidedSession mode={mode} />;
}