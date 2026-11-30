import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/server-user";
import { OnboardingShell } from "@/components/onboarding-shell";

export default async function OnboardingPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.onboardingComplete) redirect(user.role === "elder" ? "/elder" : "/family");

  return <OnboardingShell user={user} />;
}