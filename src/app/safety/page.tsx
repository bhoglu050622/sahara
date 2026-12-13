import { loadSafetyEvalReport } from "@/lib/safety-eval-server";
import { SafetyTrustPage } from "@/components/safety/safety-trust-page";

export const metadata = {
  title: "Safety",
  description:
    "Stop-9 and Ruko safety, red-flag responses, on-device privacy, Dr. Neha Mehta review, and published detection scores.",
};

export default function SafetyPage() {
  const report = loadSafetyEvalReport();
  return <SafetyTrustPage report={report} />;
}