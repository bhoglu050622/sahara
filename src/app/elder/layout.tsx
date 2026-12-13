import { ElderShell } from "@/components/elder/elder-shell";
import { dateKey, formatLongDay } from "@/lib/dates";

export default function ElderLayout({ children }: { children: React.ReactNode }) {
  return <ElderShell date={formatLongDay(dateKey(), "hi")}>{children}</ElderShell>;
}