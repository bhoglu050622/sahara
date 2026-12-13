import { LandingNav } from "@/components/pages/landing/landing-nav";
import { LandingFooter } from "@/components/pages/landing/loop-proof";
import { ST } from "@/components/pages/landing/shared";
import { ParentReportStudio } from "@/components/reports/parent-report-studio";

export const metadata = {
  title: "Add your parent's report · Sahara",
  description:
    "Upload a medical or physiotherapy report for Gemini analysis, Stop-9 safety guardrails, daily voice-call schedules, and family WhatsApp summaries.",
};

export default function PublicReportsPage() {
  return (
    <div className={`relative min-h-screen min-w-0 overflow-x-clip antialiased ${ST.page}`}>
      <LandingNav current="/reports" />
      <main className="mx-auto w-full min-w-0 max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <ParentReportStudio />
      </main>
      <LandingFooter />
    </div>
  );
}
