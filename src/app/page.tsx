import Link from "next/link";
import { ArrowRight, CirclePlay, FileCode2, HeartHandshake, KeyRound, MessageCircle, MonitorSmartphone, PhoneIncoming, ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HomeOverview } from "@/components/home-overview";
import { PROBLEM_STAT } from "@/lib/tour";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    icon: PhoneIncoming,
    title: "Sahara calls every morning",
    hi: "हर सुबह कॉल",
    body: "A normal phone call at the time you choose — works on a ₹1,000 keypad phone. No app, no smartphone, no typing.",
  },
  {
    icon: HeartHandshake,
    title: "10 minutes of guided exercise",
    hi: "10 मिनट की कसरत",
    body: "Warm Hindi or Hinglish voice, slow and respectful. Checks pain first, counts every rep aloud, asks after each one.",
  },
  {
    icon: MessageCircle,
    title: "Family gets a WhatsApp",
    hi: "परिवार को व्हाट्सऐप",
    body: "\"Papa ne aaj ka session kiya. 4 mein se 4 exercise. Dard pehle 'thoda', baad mein 'kam'.\" Urgent alerts instantly.",
  },
];

const NO_KEYS = [
  {
    icon: MonitorSmartphone,
    title: "Your browser plays the phone",
    body: "Sahara speaks Hindi aloud and listens in hi-IN (Chrome/Edge). No mic? Tap big buttons, type, or use the keypad.",
  },
  {
    icon: FileCode2,
    title: "Mocks record the exact payloads",
    body: "Every call, WhatsApp and AI request is built by the same code as live mode, and logged as the exact Twilio TwiML, Exotel ExoML, Meta JSON or OpenAI body.",
  },
  {
    icon: KeyRound,
    title: "Add keys, the same code goes live",
    body: "Put Twilio or Exotel, Meta WhatsApp and OpenAI keys in .env and restart. Nothing else changes.",
  },
];

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0 space-y-5">
          <p className="inline-flex rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
            Build for Bharat · Healthcare access
          </p>
          <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
            हर सुबह, एक प्यार भरी आवाज़।
            <span className="mt-2 block text-3xl text-primary sm:text-4xl">Daily exercise calls for elders, in Hindi, on any phone.</span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            <strong className="text-foreground">
              {PROBLEM_STAT.value} {PROBLEM_STAT.text}
            </strong>{" "}
            <span className="text-sm">({PROBLEM_STAT.source})</span>. Many have knee or back pain and a doctor&apos;s advice to exercise daily, while their
            children work far away. Sahara is a patient voice coach that calls every morning. It is not a doctor and never gives medical advice.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link href="/tour" className={cn(buttonVariants(), "h-14 rounded-full px-6 text-base whitespace-normal shadow-md sm:text-lg")}>
              <CirclePlay aria-hidden /> Start the 90-second judge tour
            </Link>
            <Link
              href="/call"
              className="inline-flex items-center gap-1.5 px-2 text-base font-semibold text-primary underline-offset-4 hover:underline"
            >
              or answer the call yourself <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">No API keys, no sign-up, no microphone needed. Everything runs on this machine.</p>
        </div>
        <HomeOverview />
      </section>

      <section aria-labelledby="no-keys" className="space-y-4 rounded-3xl bg-slate-900 p-5 text-slate-50 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="no-keys" className="text-2xl font-bold">
            How it works without keys · बिना API key के
          </h2>
          <span className="rounded-full bg-amber-300 px-3 py-1 text-sm font-semibold text-amber-950">Demo mode: key not set</span>
        </div>
        <ol className="grid gap-3 md:grid-cols-3">
          {NO_KEYS.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
              <span className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                <s.icon className="size-5" aria-hidden /> {i + 1}
              </span>
              <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-base text-slate-300">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="text-sm text-slate-300">
          See it during the tour, after any call, or from the yellow <em>Demo mode</em> badge → Provider Event Log.
        </p>
      </section>

      <section aria-labelledby="how" className="space-y-4">
        <h2 id="how" className="text-2xl font-bold">
          How it works for the family · कैसे काम करता है
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Card key={s.title}>
              <CardContent className="space-y-2">
                <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <s.icon className="size-6" aria-hidden />
                </span>
                <p className="text-sm font-semibold text-muted-foreground">Step {i + 1}</p>
                <h3 className="text-xl font-semibold">
                  {s.title} <span className="block text-base font-normal text-muted-foreground">{s.hi}</span>
                </h3>
                <p className="text-base">{s.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex gap-4 rounded-3xl bg-red-50 p-6 ring-1 ring-red-200">
        <ShieldAlert className="size-8 shrink-0 text-red-700" aria-hidden />
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-red-900">Safety first · सुरक्षा पहले</h2>
          <p className="text-base text-red-950">
            If {"\u201C"}chakkar{"\u201D"}, {"\u201C"}seene mein dard{"\u201D"}, {"\u201C"}saans phool rahi{"\u201D"}, a fall, or sharp pain
            ({"\u201C"}tees{"\u201D"}, {"\u201C"}dukhta hai{"\u201D"}) comes up, Sahara stops at once — {"\u201C"}Ruk jaiye, baith jaiye{"\u201D"} — and
            alerts the family on WhatsApp.
          </p>
        </div>
      </section>
    </div>
  );
}
