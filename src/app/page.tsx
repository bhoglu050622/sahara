import Link from "next/link";
import { CalendarHeart, HeartHandshake, MessageCircle, PhoneIncoming, ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { HomeOverview } from "@/components/home-overview";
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

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5">
          <p className="inline-flex rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
            Build for Bharat · Healthcare access
          </p>
          <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
            हर सुबह, एक प्यार भरी आवाज़।
            <span className="mt-2 block text-3xl text-primary sm:text-4xl">Daily exercise calls for elders, in Hindi, on any phone.</span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            For parents with knee or back pain and adults recovering from a fracture in cities like Jamshedpur, while their children work
            far away. Sahara is a patient voice coach. It is not a doctor and never gives medical advice.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/call?demo=happy-path" className={cn(buttonVariants(), "h-14 rounded-full px-6 text-lg")}>
              <PhoneIncoming aria-hidden /> Try the judge demo, no keys needed
            </Link>
            <Link href="/call?start=1" className={cn(buttonVariants({ variant: "secondary" }), "h-14 rounded-full px-6 text-lg")}>
              Start call · कॉल आज़माएँ
            </Link>
            <Link href="/setup" className={cn(buttonVariants({ variant: "outline" }), "h-14 rounded-full px-6 text-lg")}>
              Family setup · सेटअप
            </Link>
            <Link href="/dashboard" className={cn(buttonVariants({ variant: "ghost" }), "h-14 rounded-full px-6 text-lg")}>
              <CalendarHeart aria-hidden /> Dashboard
            </Link>
          </div>
        </div>
        <HomeOverview />
      </section>

      <section aria-labelledby="how" className="space-y-4">
        <h2 id="how" className="text-2xl font-bold">
          How it works · कैसे काम करता है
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
