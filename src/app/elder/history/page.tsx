"use client";

import { Suspense } from "react";
import { DataScreenSkeleton } from "@/components/data-screen-shell";
import { ElderHistoryList } from "@/components/elder/history-list";

export default function ElderHistoryPage() {
  return (
    <Suspense fallback={<DataScreenSkeleton variant="history" />}>
      <ElderHistoryList />
    </Suspense>
  );
}