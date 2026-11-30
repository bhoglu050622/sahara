import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth/server-user";
import { OnboardingForm } from "@/components/onboarding-form";

export default async function OnboardingPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.onboardingComplete) redirect(user.role === "elder" ? "/elder" : "/family");

  return (
    <main className="min-h-screen bg-[#FAF6F1] px-4 py-10">
      <h1 className="text-center font-[family-name:var(--font-mukta)] text-3xl font-bold">सेटअप</h1>
      <p className="mt-2 text-center text-[#6B5C4E]">Once · 2–3 minutes</p>
      <div className="mt-8">
        <OnboardingForm user={user} />
      </div>
    </main>
  );
}