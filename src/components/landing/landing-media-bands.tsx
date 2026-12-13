"use client";

import { MediaAsset } from "@/components/media/media-asset";
import { InViewSection } from "@/components/landing/in-view-section";
import { useI18n } from "@/components/i18n-provider";
import { PUNJABI_BAND_SPOKEN } from "@/lib/content/punjabi-band";
import { LANDING_MOVE_IDS, landingExerciseCaption } from "@/lib/landing-exercise-media";
import { cn } from "@/lib/utils";

export function FamilyUpdateAside({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-md", className)}>
      <MediaAsset
        id="family-update"
        reveal
        watermarkSafe
        figureClassName="aspect-[3/4] max-h-[280px] w-full md:max-h-[320px]"
        sizes="(max-width: 767px) 80vw, 280px"
      />
    </div>
  );
}

export function AnyPhoneBand() {
  const { t } = useI18n();
  return (
    <InViewSection id="phones" className="bg-paper-2 px-5 py-5 md:px-8 md:py-12">
      <div className="mx-auto grid max-w-[1240px] gap-8 lg:grid-cols-12 lg:items-center">
        <div className="relative lg:col-span-7">
          <div className="photo-band-scrim relative overflow-hidden rounded-md">
            <MediaAsset
              id="keypad-9"
              kenBurns
              watermarkSafe
              reveal
              figureClassName="aspect-video max-h-[11rem] w-full md:max-h-none"
              sizes="(max-width: 1024px) 100vw, 58vw"
            />
            <div className="pointer-events-none absolute inset-0 bg-paper/75" aria-hidden />
          </div>
        </div>
        <div className="lg:col-span-5">
          <p className="font-mono text-small font-semibold text-ink-3" data-reveal style={{ "--i": 0 } as React.CSSProperties}>
            9
          </p>
          <h2 className="mt-2 font-display text-h3 font-semibold md:text-h2" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
            {t("landing.photoPhones")}
          </h2>
          <p className="mt-4 text-lead text-ink-2" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
            {t("landing.ledger.todayCall")}
          </p>
          <p className="mt-3 text-small text-ink-2" data-reveal style={{ "--i": 3 } as React.CSSProperties}>
            {t("safety.stopThree1")}
          </p>
        </div>
      </div>
    </InViewSection>
  );
}

export function LanguageBand() {
  const { t } = useI18n();
  return (
    <InViewSection className="mx-auto max-w-[1240px] px-5 py-5 md:px-8 md:py-14">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <h2 className="font-display text-h3 font-semibold md:text-h2" data-reveal style={{ "--i": 0 } as React.CSSProperties}>
            {t("landing.ledger.lang")}
          </h2>
          <p
            className="mt-4 font-gurmukhi text-title font-semibold leading-relaxed text-ink"
            lang="pa"
            data-reveal
            style={{ "--i": 1 } as React.CSSProperties}
          >
            {PUNJABI_BAND_SPOKEN}
          </p>
          <p className="mt-2 text-lead text-ink-2" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
            {t("landing.bandPunjabiGloss")}
          </p>
          <p className="mt-4 text-small text-ink-2" data-reveal style={{ "--i": 3 } as React.CSSProperties}>
            {t("landing.bandLiveSummary")}
          </p>
        </div>
        <div className="lg:col-span-7">
          <MediaAsset
            id="sikh-punjab"
            parallax
            reveal
            watermarkSafe
            figureClassName="aspect-[4/3] w-full rounded-md"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
      </div>
    </InViewSection>
  );
}

export function ExerciseScrollRow({ className }: { className?: string }) {
  const { locale } = useI18n();
  return (
    <ul
      className={cn(
        "flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
      data-testid="landing-exercise-scroll"
    >
      {LANDING_MOVE_IDS.map((id) => (
        <li key={id} className="w-[7.5rem] shrink-0 snap-start md:w-[9.5rem]">
          <MediaAsset
            id={id}
            preferVector
            figureClassName={cn(
              "illustration-fade aspect-square max-h-28 w-full rounded-md border border-rule bg-sheet p-1.5 md:max-h-none md:p-2",
            )}
            sizes="160px"
          />
          <p className="mt-2 text-center text-caption font-medium leading-snug text-ink-2">
            {landingExerciseCaption(id, locale)}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function SessionWorksBand() {
  const { t } = useI18n();
  return (
    <InViewSection id="session" className="hang-rule mx-auto hidden max-w-[1240px] px-5 py-6 md:block md:px-8 md:py-12">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-small font-semibold text-ink-3" data-reveal>
            {t("landing.callOverline")}
          </p>
          <h2 className="mt-2 font-display text-h3 font-semibold md:text-h2" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
            {t("landing.callStep3Title")}
          </h2>
          <p className="mt-2 max-w-2xl text-lead text-ink-2" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
            {t("landing.callStep3Note")}
          </p>
        </div>
        <div className="hidden w-[7.5rem] shrink-0 md:block" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
          <MediaAsset
            id="seated-march"
            reveal
            watermarkSafe
            figureClassName="aspect-[4/3] w-full rounded-md"
            sizes="120px"
            variant="thumb"
          />
        </div>
      </div>
      <div className="mt-6" data-reveal style={{ "--i": 3 } as React.CSSProperties}>
        <ExerciseScrollRow />
      </div>
    </InViewSection>
  );
}