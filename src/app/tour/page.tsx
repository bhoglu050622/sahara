import type { Metadata } from "next";
import { JudgeTour } from "@/components/tour/judge-tour";

export const metadata: Metadata = {
  title: "Judge tour · Sahara",
  description: "Sahara's whole story in about 90 seconds: the call, the safety stop, the family WhatsApp, the dashboard and the exact provider payloads.",
};

export default function TourPage() {
  return <JudgeTour />;
}
