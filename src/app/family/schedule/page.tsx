import { ScheduleEditor } from "@/components/family/schedule-editor";
import { PageTitle } from "@/components/page-title";

export default function FamilySchedulePage() {
  return (
    <div>
      <PageTitle en="Call time" hi="कॉल का समय" />
      <ScheduleEditor />
    </div>
  );
}
