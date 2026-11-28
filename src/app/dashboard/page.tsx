import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/dashboard";

export const metadata: Metadata = { title: "Family dashboard · डैशबोर्ड — Sahara" };

export default function DashboardPage() {
  return <Dashboard />;
}
