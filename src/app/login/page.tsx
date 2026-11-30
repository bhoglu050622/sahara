import Link from "next/link";
import { PhoneAuthForm } from "@/components/auth/phone-auth-form";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#FAF6F1]">
      <header className="border-b border-[#E8D8C4] px-4 py-4">
        <Link href="/" className="font-[family-name:var(--font-mukta)] text-xl font-bold text-[#0D7C66]">
          सहारा
        </Link>
      </header>
      <main className="px-4 py-10">
        <h1 className="text-center font-[family-name:var(--font-mukta)] text-3xl font-bold">लॉग इन</h1>
        <p className="mt-2 text-center text-[#6B5C4E]">Mobile OTP · sandbox, no real SMS</p>
        <div className="mt-8">
          <PhoneAuthForm mode="login" />
        </div>
      </main>
    </div>
  );
}