"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useAppState } from "@/lib/client/use-app-state";
import { todaySession } from "@/lib/elder-home";
import { elderSeed } from "@/lib/elder/view-model";
import { useI18n } from "@/components/i18n-provider";
import {
  ElderHomeActions,
} from "@/components/pages/elder/elder-home-actions";
import {
  ElderHomeLoadingCard,
  ElderHomeStatusCard,
} from "@/components/pages/elder/elder-home-status-card";
import { RukoReminder } from "@/components/pages/elder/ruko-reminder";
import { PressSpring } from "@/components/ui/motion-primitives";

const EXERCISES_TOTAL = elderSeed.exercises.total;

export function ElderHomePage() {
  const { data, loading, error } = useAppState({ pollMs: 5000 });
  const { locale, pick } = useI18n();
  const router = useRouter();

  const onRetry = useCallback(() => {
    router.refresh();
  }, [router]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[560px] min-w-0 pb-4">
        <ElderHomeLoadingCard />
      </div>
    );
  }

  if (error || !data?.elder) {
    return (
      <div className="mx-auto max-w-[560px] min-w-0 pb-4">
        <div
          className="space-y-4 rounded-card border border-laal/30 bg-laal-50/50 p-6 text-elder text-laal-dark"
          role="alert"
        >
          <p>
            {pick(
              "Could not load your profile. Please try again.",
              "प्रोफ़ाइल नहीं खुली। दोबारा कोशिश करिए।",
            )}
          </p>
          <PressSpring
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-14 items-center gap-2 rounded-btn border border-laal bg-sheet px-5 font-bold text-laal-dark hover:bg-laal-50 focus-visible:shadow-focus"
          >
            <RefreshCw className="size-5" aria-hidden />
            {pick("Try again", "फिर से कोशिश करें")}
          </PressSpring>
        </div>
      </div>
    );
  }

  const today = todaySession(data.sessions);
  const stoppedToday = today?.status === "stopped" && Boolean(today.redFlag);
  const doneToday = today?.status === "completed";

  return (
    <div className="mx-auto max-w-[560px] min-w-0 space-y-6 pb-4 sm:space-y-8">
      <ElderHomeStatusCard
        pick={pick}
        locale={locale}
        callTime={data.elder.callTime}
        today={today}
        stoppedToday={stoppedToday}
        doneToday={doneToday}
        exercisesTotalFallback={EXERCISES_TOTAL}
      />
      <ElderHomeActions pick={pick} doneToday={doneToday} stoppedToday={stoppedToday} />
      {!stoppedToday && <RukoReminder pick={pick} />}
    </div>
  );
}