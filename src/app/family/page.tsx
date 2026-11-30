import { Dashboard } from "@/components/dashboard/dashboard";
import { PageTitle } from "@/components/page-title";

export default function FamilyDashboardPage() {
  return (
    <div>
      <PageTitle en="Family dashboard" hi="परिवार डैशबोर्ड" />
      <Dashboard />
    </div>
  );
}
