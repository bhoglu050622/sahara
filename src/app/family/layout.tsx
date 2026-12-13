import { FamilyShell } from "@/components/family/family-shell";
import { dateKey, formatLongDay } from "@/lib/dates";

export default function FamilyLayout({ children }: { children: React.ReactNode }) {
  return <FamilyShell date={formatLongDay(dateKey(), "en-IN")}>{children}</FamilyShell>;
}
