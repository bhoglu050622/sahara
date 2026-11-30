export default function ElderSosPage() {
  return (
    <div className="space-y-4 rounded-2xl border-2 border-[#B42318] bg-[#FEF3F2] p-6">
      <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-bold text-[#B42318]">तुरंत मदद</h1>
      <p className="text-lg leading-relaxed">
        If you feel chest pain, breathlessness, or you have fallen — stop exercising and call your family or <strong>112</strong>.
      </p>
      <p className="font-[family-name:var(--font-mukta)] text-lg">
        सीने में दर्द, घबराहट या गिरने की स्थिति में कसरत बंद करें और परिवार या <strong>112</strong> पर कॉल करें।
      </p>
      <a href="tel:112" className="flex min-h-14 items-center justify-center rounded-2xl bg-[#B42318] text-lg font-bold text-white">
        Call 112
      </a>
      <p className="text-xs text-[#8A7968]">Sahara is not an emergency service.</p>
    </div>
  );
}