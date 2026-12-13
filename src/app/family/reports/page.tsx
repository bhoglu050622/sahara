import { ParentReportStudio } from "@/components/reports/parent-report-studio";

export const metadata = {
  title: "Parent's Report · Sahara",
};

export default function FamilyReportsPage() {
  return <ParentReportStudio embeddedInFamily />;
}
