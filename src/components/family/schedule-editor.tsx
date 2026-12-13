"use client";

import { Suspense } from "react";
import { useAppState } from "@/lib/client/use-app-state";
import { resolveDataScreenPhase } from "@/lib/data-screen-state";
import { useForcedDataState } from "@/lib/client/use-forced-data-state";
import {
  ScheduleEmpty,
  ScheduleLoading,
  SchedulePageContent,
} from "@/components/pages/family-schedule/schedule-page-content";

export function ScheduleEditor() {
  return (
    <Suspense fallback={<ScheduleLoading />}>
      <ScheduleEditorBody />
    </Suspense>
  );
}

function ScheduleEditorBody() {
  const forced = useForcedDataState();
  const { data, loading, error, refresh } = useAppState();

  const phase = resolveDataScreenPhase(forced, {
    loading,
    error: error ?? null,
    isEmpty: Boolean(!loading && !data?.elder),
  });

  if (phase === "loading" || (loading && !data)) {
    return <ScheduleLoading />;
  }

  if (phase === "error" || error) {
    return <ScheduleEmpty onRetry={() => void refresh()} />;
  }

  if (phase !== "ready" || !data?.elder) {
    return <ScheduleEmpty />;
  }

  return (
    <SchedulePageContent
      key={`${data.elder.callTime}-${data.elder.updatedAt}`}
      elder={data.elder}
      sessions={data.sessions}
      onSaved={refresh}
    />
  );
}