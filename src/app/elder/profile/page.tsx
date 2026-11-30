import { SetupForm } from "@/components/setup-form";
import { PageTitle } from "@/components/page-title";

export default function ElderProfilePage() {
  return (
    <div>
      <PageTitle en="Profile" hi="प्रोफ़ाइल" />
      <SetupForm />
    </div>
  );
}
