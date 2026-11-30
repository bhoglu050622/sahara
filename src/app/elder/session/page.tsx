import { CallScreen } from "@/components/call/call-screen";

export default function ElderSessionPage() {
  return (
    <div>
      <h1 className="mb-4 font-[family-name:var(--font-mukta)] text-2xl font-bold">आज की कसरत</h1>
      <p className="mb-4 text-sm text-[#6B5C4E]">Speak in Hindi when the mic is on. Buttons are backup only.</p>
      <CallScreen />
    </div>
  );
}