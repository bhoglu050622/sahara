import { ElderChrome } from "@/components/elder-chrome";

export default function ElderLayout({ children }: { children: React.ReactNode }) {
  return <ElderChrome>{children}</ElderChrome>;
}