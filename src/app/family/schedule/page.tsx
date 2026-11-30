import { ScheduleEditor } from "@/components/family/schedule-editor";

export default function FamilySchedulePage() {
  return (
    <div>
      <h1 className="mb-4 font-[family-name:var(--font-mukta)] text-2xl font-bold">कॉल का समय</h1>
      <ScheduleEditor />
    </div>
  );
}