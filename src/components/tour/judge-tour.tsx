"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BellRing,
  CalendarHeart,
  CheckCircle2,
  Code2,
  MoreVertical,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  TriangleAlert,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Transcript } from "@/components/transcript";
import { WhatsAppBubble } from "@/components/whatsapp-bubble";
import { TelecomStatusBar } from "@/components/call/telecom-status-bar";
import { ProviderEventLogDrawer } from "@/components/provider-event-log";
import type { IvrStage } from "@/lib/conversation/engine-meta";
import { prettyXml } from "@/lib/event-tabs";
import { computeStats } from "@/lib/stats";
import { STATUS_META } from "@/lib/labels";
import { redFlagReason } from "@/lib/summary";
import { planTourCall, PROBLEM_STAT, sessionPayload, TOUR_CHAPTERS, TOUR_TIMING, tourTotalMs, type TourPane } from "@/lib/tour";
import { cn } from "@/lib/utils";
import type { Alert, Elder, ProviderEvent, SessionRecord, TranscriptLine, WhatsAppMessage } from "@/lib/types";

class Cancelled extends Error {}

interface DashboardSnapshot {
  weekDone: number;
  streak: number;
  openAlerts: number;
  session: SessionRecord | null;
  alert: Alert | null;
}

interface Proof {
  whatsapp: ProviderEvent | null;
  call: ProviderEvent | null;
}

function Pane({
  title,
  subtitle,
  icon: Icon,
  active,
  dim,
  children,
  paneRef,
}: {
  title: string;
  subtitle: string;
  icon: typeof Smartphone;
  active: boolean;
  dim: boolean;
  children: React.ReactNode;
  paneRef?: React.Ref<HTMLElement>;
}) {
  return (
    <section
      ref={paneRef}
      aria-label={title}
      className={cn(
        "flex min-w-0 scroll-mt-40 flex-col gap-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border transition-all duration-500",
        active && "shadow-lg ring-2 ring-primary",
        dim && "opacity-55 saturate-50",
      )}
    >
      <header className="flex items-center gap-2">
        <span className={cn("grid size-9 place-items-center rounded-xl", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

export function JudgeTour() {
  const [elder, setElder] = useState<Elder | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chapter, setChapter] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [stage, setStage] = useState<IvrStage | null>(null);
  const [halted, setHalted] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [caption, setCaption] = useState<{ text: string; alt?: string; alert: boolean } | null>(null);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [dash, setDash] = useState<DashboardSnapshot | null>(null);
  const [proof, setProof] = useState<Proof | null>(null);
  const [proofTab, setProofTab] = useState<"whatsapp" | "call">("whatsapp");
  const [runError, setRunError] = useState<string | null>(null);
  const [wireOpen, setWireOpen] = useState(false);

  const tokenRef = useRef(0);
  const pausedRef = useRef(false);
  const elapsedRef = useRef(0);
  const phoneRef = useRef<HTMLElement>(null);
  const whatsappRef = useRef<HTMLElement>(null);
  const dashboardRef = useRef<HTMLElement>(null);
  const transcriptBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = transcriptBoxRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [lines.length]);

  const chatBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = chatBoxRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages.length, typing]);

  const plan = useMemo(
    () => (elder ? planTourCall({ salutation: elder.salutation, condition: elder.condition, language: elder.language, callTime: elder.callTime }) : null),
    [elder],
  );
  const total = plan ? tourTotalMs(plan) : 1;

  useEffect(() => {
    let alive = true;
    fetch("/api/state", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(`Server responded ${r.status}`);
        return r.json();
      })
      .then((d: { elder: Elder }) => alive && setElder(d.elder))
      .catch((e: Error) => alive && setLoadError(e.message || "Could not reach the local server"));
    return () => {
      alive = false;
    };
  }, []);

  const cancelRun = useCallback(() => {
    tokenRef.current += 1;
  }, []);

  const wait = useCallback(async (ms: number, token: number) => {
    let left = ms;
    while (left > 0) {
      if (token !== tokenRef.current) throw new Cancelled();
      const slice = Math.min(100, left);
      await new Promise((r) => setTimeout(r, slice));
      if (pausedRef.current) continue;
      left -= slice;
      elapsedRef.current += slice;
      setElapsed(elapsedRef.current);
    }
    if (token !== tokenRef.current) throw new Cancelled();
  }, []);

  const run = useCallback(async () => {
    if (!elder || !plan) return;
    const token = ++tokenRef.current;
    pausedRef.current = false;
    elapsedRef.current = 0;
    setPaused(false);
    setRunning(true);
    setFinished(false);
    setRunError(null);
    setElapsed(0);
    setChapter(0);
    setStage(null);
    setHalted(false);
    setDispatching(false);
    setLines([]);
    setCaption(null);
    setMessages([]);
    setTyping(false);
    setDash(null);
    setProof(null);
    setProofTab("whatsapp");

    const post = async (url: string, body?: unknown) => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`${url} responded ${res.status}`);
      return res.json();
    };

    try {
      await wait(TOUR_TIMING.problem, token);

      setChapter(1);
      setStage("ringing");
      const startedAt = new Date();
      void post("/api/calls").catch(() => undefined);
      await wait(TOUR_TIMING.ring, token);
      setStage("answered");

      const transcript: TranscriptLine[] = [];
      for (const frame of plan.frames) {
        await wait(frame.delayMs, token);
        const idx = TOUR_CHAPTERS.findIndex((c) => c.id === frame.chapter);
        setChapter((c) => Math.max(c, idx));
        transcript.push(frame.line);
        if (frame.kind === "sahara") {
          if (!frame.isCount) setCaption({ text: frame.line.text, alt: frame.line.alt, alert: frame.alert });
          setLines((l) => [...l, frame.line]);
        } else {
          setStage(frame.redFlag ? "safety_halt" : "gather");
          if (frame.redFlag) setHalted(true);
          setLines((l) => [
            ...l,
            { ...frame.line, intentBadge: frame.redFlag ? `RED FLAG: ${plan.finalState.redFlag?.category ?? "stop"}` : undefined },
          ]);
        }
      }
      await wait(TOUR_TIMING.hangup, token);
      setStage("hangup");

      setChapter(3);
      const saved: { session: SessionRecord; alerts: Alert[]; messages: WhatsAppMessage[] } = await post(
        "/api/sessions",
        sessionPayload(plan.finalState, transcript, startedAt, new Date()),
      );
      if (token !== tokenRef.current) throw new Cancelled();
      setDispatching(true);
      const ordered = [...saved.messages].sort((a, b) => (a.kind === "alert" ? -1 : b.kind === "alert" ? 1 : 0));
      setMessages(ordered.slice(0, 1));
      await wait(TOUR_TIMING.alertToSummary, token);
      setMessages(ordered);
      setTyping(true);
      await wait(TOUR_TIMING.typing, token);
      const urgent = saved.alerts.find((a) => a.severity === "urgent");
      const reply: { message: WhatsAppMessage } = await post("/api/messages/reply", {
        alertId: urgent?.id,
        sessionId: saved.session.id,
        body: "Main abhi call kar raha hoon",
      });
      setTyping(false);
      setMessages([...ordered, reply.message]);
      await wait(TOUR_TIMING.afterReply, token);

      setChapter(4);
      const state: { sessions: SessionRecord[]; alerts: Alert[] } = await fetch("/api/state", { cache: "no-store" }).then((r) => r.json());
      const stats = computeStats(state.sessions, state.alerts);
      setDash({
        ...stats,
        session: state.sessions.find((s) => s.id === saved.session.id) ?? saved.session,
        alert: state.alerts.find((a) => a.id === urgent?.id) ?? null,
      });
      await wait(TOUR_TIMING.dashboard, token);

      setChapter(5);
      const [wa, call] = await Promise.all([
        fetch(`/api/events?kind=whatsapp&sessionId=${saved.session.id}&limit=5`).then((r) => r.json()),
        fetch(`/api/events?kind=telephony&limit=1`).then((r) => r.json()),
      ]);
      const waEvents: ProviderEvent[] = wa.events ?? [];
      setProof({
        whatsapp: waEvents.find((e) => /URGENT/i.test(e.label)) ?? waEvents[0] ?? null,
        call: (call.events ?? [])[0] ?? null,
      });
      await wait(TOUR_TIMING.proof, token);

      setFinished(true);
      setRunning(false);
    } catch (err) {
      if (err instanceof Cancelled) return;
      setRunError((err as Error).message || "The tour stopped unexpectedly");
      setRunning(false);
    }
  }, [elder, plan, wait]);

  useEffect(() => {
    if (!plan) return;
    const t = window.setTimeout(() => void run(), 600);
    return () => {
      clearTimeout(t);
      cancelRun();
    };
  }, [plan, run, cancelRun]);

  const current = TOUR_CHAPTERS[chapter]!;
  const activePane: TourPane = finished ? "all" : current.pane;

  useEffect(() => {
    if (activePane === "all" || !window.matchMedia("(max-width: 1023px)").matches) return;
    const target = { phone: phoneRef, whatsapp: whatsappRef, dashboard: dashboardRef }[activePane];
    target.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activePane]);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  };

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl bg-card p-6 ring-1 ring-border">
        <p className="text-lg font-semibold">The tour could not start</p>
        <p className="mt-1 text-muted-foreground">{loadError}. Is the Sahara server running? Try reloading the page.</p>
        <Button className="mt-4 h-11 px-4" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    );
  }

  if (!elder || !plan) {
    return <p className="py-24 text-center text-lg text-muted-foreground">Preparing the tour… · टूर तैयार हो रहा है…</p>;
  }

  const salutation = elder.salutation;
  const pct = Math.min(100, Math.round((elapsed / total) * 100));
  const remaining = Math.max(0, Math.round((total - elapsed) / 1000));
  const dimFor = (p: Exclude<TourPane, "all">) => activePane !== "all" && activePane !== p;

  return (
    <div className="space-y-5">
      <ProviderEventLogDrawer open={wireOpen} onClose={() => setWireOpen(false)} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Judge tour · जज टूर</p>
          <h1 className="text-3xl font-bold tracking-tight">Sahara in 90 seconds</h1>
          <p className="text-muted-foreground">One real call through the real engine. Every message and number below is produced live by this app.</p>
        </div>
        <div className="flex items-center gap-2">
          {running && (
            <Button variant="outline" className="h-11 px-4" onClick={togglePause} aria-pressed={paused}>
              {paused ? <Play aria-hidden /> : <Pause aria-hidden />} {paused ? "Resume" : "Pause"}
            </Button>
          )}
          <Button variant="outline" className="h-11 px-4" onClick={() => void run()}>
            <RotateCcw aria-hidden /> Restart
          </Button>
        </div>
      </div>

      <div className="sticky top-[73px] z-30 -mx-4 bg-background/95 px-4 py-2 backdrop-blur">
        <ol className="grid grid-cols-6 gap-1.5" aria-label="Tour chapters">
          {TOUR_CHAPTERS.map((c, i) => (
            <li key={c.id} className="min-w-0">
              <div
                className={cn(
                  "h-1.5 rounded-full transition-colors duration-500",
                  i < chapter || finished ? "bg-primary" : i === chapter ? "bg-primary/60" : "bg-muted",
                )}
              />
              <p
                className={cn(
                  "mt-1 hidden truncate text-sm font-semibold sm:block",
                  i === chapter && !finished ? "text-foreground" : "text-muted-foreground",
                )}
                aria-current={i === chapter && !finished ? "step" : undefined}
              >
                {i + 1}. {c.title}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-1 text-sm font-semibold sm:hidden">
          {finished ? "Tour complete · टूर पूरा" : `${chapter + 1}/${TOUR_CHAPTERS.length} · ${current.title} · ${current.titleHi}`}
        </p>
      </div>
      <div
          key={finished ? "done" : current.id}
          className={cn(
            "animate-in fade-in slide-in-from-bottom-2 rounded-2xl p-4 duration-500 sm:p-5",
            current.id === "safety" && !finished ? "bg-red-50 ring-2 ring-red-300" : "bg-secondary",
          )}
          aria-live="polite"
        >
          {finished ? (
            <p className="text-lg font-semibold sm:text-xl">That&apos;s the whole loop: call → safety stop → family alerted → dashboard → exact payloads.</p>
          ) : (
            <>
              <p className="text-sm font-semibold text-muted-foreground">
                Chapter {chapter + 1} of {TOUR_CHAPTERS.length} · {current.titleHi}
                {paused && <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-amber-950">Paused</span>}
              </p>
              {current.id === "problem" ? (
                <p className="mt-1 text-lg leading-snug sm:text-xl">
                  <strong className="text-primary">{PROBLEM_STAT.value}</strong> {PROBLEM_STAT.text}
                  <span className="text-sm text-muted-foreground"> ({PROBLEM_STAT.source})</span>.{" "}
                  {current.caption.slice(`${PROBLEM_STAT.value} ${PROBLEM_STAT.text}. `.length)}
                </p>
              ) : (
                <p className="mt-1 text-lg leading-snug sm:text-xl">{current.caption}</p>
              )}
              <p className="mt-1 text-base text-muted-foreground">{current.captionHi}</p>
            </>
          )}
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${finished ? 100 : pct}%` }} />
            </div>
            <span className="w-14 text-right text-xs font-medium text-muted-foreground tabular-nums">{finished ? "done" : `~${remaining}s`}</span>
          </div>
      </div>

      {runError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-50 p-4 text-red-900 ring-1 ring-red-200">
          <p>
            <strong>The tour hit an error:</strong> {runError}
          </p>
          <Button className="h-10 px-4" onClick={() => void run()}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Pane
          paneRef={phoneRef}
          title={`${salutation}'s phone`}
          subtitle={`${elder.city || "Home"} · keypad phone, no app`}
          icon={Smartphone}
          active={activePane === "phone"}
          dim={dimFor("phone")}
        >
          {stage && <TelecomStatusBar stage={stage} halted={halted} dispatching={dispatching} />}
          <div className="rounded-2xl bg-gradient-to-b from-stone-900 to-stone-800 p-4 text-white">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-orange-400 to-rose-500 text-xl font-bold",
                  stage === "ringing" && "animate-ring-pulse",
                )}
              >
                स
              </span>
              <div className="leading-tight">
                <p className="font-semibold">Sahara · सहारा</p>
                <p className="text-sm text-white/70">
                  {!stage ? `Next call at 7:30 AM` : stage === "ringing" ? "Ringing… · घंटी बज रही है" : stage === "hangup" ? "Call ended · कॉल समाप्त" : "Connected · जुड़ा हुआ"}
                </p>
              </div>
            </div>
            <div
              key={caption?.text ?? "idle"}
              className={cn(
                "mt-3 min-h-24 animate-in fade-in rounded-xl p-3 duration-300",
                caption?.alert ? "bg-red-600" : "bg-white/10",
              )}
            >
              {caption ? (
                <>
                  <p className="text-lg leading-snug font-semibold">{caption.text}</p>
                  {caption.alt && <p className="mt-1 text-sm text-white/80">{caption.alt}</p>}
                </>
              ) : (
                <p className="text-white/70">
                  {salutation} has knee pain and a doctor&apos;s advice to exercise daily. {elder.familyName} works far away.
                </p>
              )}
            </div>
          </div>
          <div ref={transcriptBoxRef} className="h-52 overflow-y-auto scroll-smooth rounded-2xl bg-muted/50 p-3">
            <Transcript
              lines={lines}
              elderLabel={salutation}
              autoScroll={false}
              emptyText="The call transcript appears here. · बातचीत यहाँ दिखेगी।"
            />
          </div>
        </Pane>

        <Pane
          paneRef={whatsappRef}
          title={`${elder.familyName}'s WhatsApp`}
          subtitle={elder.familyRelation || "Family"}
          icon={BellRing}
          active={activePane === "whatsapp"}
          dim={dimFor("whatsapp")}
        >
          <div className="overflow-hidden rounded-2xl ring-1 ring-border">
            <div className="flex items-center gap-2 bg-whatsapp-dark px-3 py-2.5 text-white">
              <ArrowLeft className="size-4 opacity-80" aria-hidden />
              <span className="grid size-8 place-items-center rounded-full bg-orange-500 font-bold">स</span>
              <p className="min-w-0 flex-1 truncate text-sm font-semibold">Sahara · {salutation} updates</p>
              <MoreVertical className="size-4 opacity-80" aria-hidden />
            </div>
            <div ref={chatBoxRef} className="h-[24rem] space-y-2 overflow-y-auto scroll-smooth bg-whatsapp-bg p-3">
              {messages.length === 0 && !typing && (
                <p className="py-16 text-center text-sm text-stone-600">
                  Nothing yet. Sahara messages {elder.familyName} after every call, and at once if something is wrong.
                </p>
              )}
              {messages.map((m) => (
                <div key={m.id} className="animate-in fade-in slide-in-from-bottom-3 duration-500">
                  <WhatsAppBubble message={m} compact />
                </div>
              ))}
              {typing && (
                <p className="w-fit animate-in fade-in rounded-xl bg-white px-3 py-2 text-sm text-stone-600 shadow-sm">
                  {elder.familyName} is replying…
                </p>
              )}
            </div>
          </div>
        </Pane>

        <Pane
          paneRef={dashboardRef}
          title={chapter >= 5 ? "Dashboard + wire proof" : "Family dashboard"}
          subtitle="What the family sees, and what was sent"
          icon={CalendarHeart}
          active={activePane === "dashboard"}
          dim={dimFor("dashboard")}
        >
          {!dash ? (
            <p className="rounded-2xl bg-muted/50 py-16 text-center text-sm text-muted-foreground">
              Calendar, pain trend and alerts update after the call.
            </p>
          ) : (
            <div className="animate-in fade-in space-y-3 duration-500">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-muted p-2">
                  <p className="text-xl font-bold">{dash.weekDone}/7</p>
                  <p className="text-xs text-muted-foreground">this week</p>
                </div>
                <div className="rounded-xl bg-muted p-2">
                  <p className="text-xl font-bold">{dash.streak}</p>
                  <p className="text-xs text-muted-foreground">day streak</p>
                </div>
                <div className={cn("rounded-xl p-2", dash.openAlerts ? "bg-red-100" : "bg-emerald-50")}>
                  <p className="text-xl font-bold">{dash.openAlerts}</p>
                  <p className="text-xs text-muted-foreground">open alerts</p>
                </div>
              </div>
              {dash.session && (
                <div className="rounded-xl bg-muted/60 p-3 text-sm">
                  <p className="flex items-center gap-2">
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_META[dash.session.status].chip)}>
                      {STATUS_META[dash.session.status].en} · {STATUS_META[dash.session.status].hi}
                    </span>
                    <span className="font-semibold">
                      {dash.session.exercisesDone}/{dash.session.exercisesTotal} exercises
                    </span>
                  </p>
                  {dash.session.redFlag && (
                    <p className="mt-2 flex items-start gap-1.5 text-red-800">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {redFlagReason(dash.session.redFlag)}
                    </p>
                  )}
                </div>
              )}
              {dash.alert && (
                <p
                  className={cn(
                    "flex items-center gap-2 rounded-xl p-3 text-sm font-medium",
                    dash.alert.acknowledged ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900",
                  )}
                >
                  {dash.alert.acknowledged ? <CheckCircle2 className="size-4" aria-hidden /> : <ShieldAlert className="size-4" aria-hidden />}
                  {dash.alert.acknowledged ? `Alert handled — ${elder.familyName} replied on WhatsApp` : "Alert open"}
                </p>
              )}
            </div>
          )}

          {proof && (
            <div className="animate-in fade-in slide-in-from-bottom-3 space-y-2 duration-500">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  <Code2 className="size-4" aria-hidden /> Exact request
                </p>
                <div className="flex gap-1" role="tablist" aria-label="Payload">
                  {(
                    [
                      ["whatsapp", "WhatsApp · Meta"],
                      ["call", "Call · TwiML"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={proofTab === id}
                      onClick={() => setProofTab(id)}
                      className={cn("rounded-lg px-2 py-1 text-xs font-medium", proofTab === id ? "bg-sky-100 text-sky-900 ring-1 ring-sky-300" : "bg-muted")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs font-semibold text-amber-800">Demo mode: this is exactly what would be sent</p>
              <ProofBody event={proofTab === "whatsapp" ? proof.whatsapp : proof.call} kind={proofTab} />
              <button type="button" className="text-sm font-medium text-primary underline-offset-4 hover:underline" onClick={() => setWireOpen(true)}>
                Open the full Provider Event Log →
              </button>
            </div>
          )}
        </Pane>
      </div>

      {finished && (
        <section className="animate-in fade-in slide-in-from-bottom-4 grid gap-4 rounded-3xl bg-card p-5 ring-1 ring-border duration-500 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-xl font-bold">Now try it yourself · अब आप आज़माइए</h2>
            <p className="text-muted-foreground">
              Watch a full 4/4 session, or answer {salutation}&apos;s call yourself by voice (Chrome/Edge), big buttons or the keypad. Sahara is an exercise coach,
              not a doctor.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/call?demo=happy-path" className={cn(buttonVariants(), "h-12 rounded-full px-5 text-base")}>
              <PhoneCall aria-hidden /> Full session demo
            </Link>
            <Link href="/call" className={cn(buttonVariants({ variant: "secondary" }), "h-12 rounded-full px-5 text-base")}>
              Answer the call yourself
            </Link>
            <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full px-5 text-base")}>
              Full dashboard
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

function ProofBody({ event, kind }: { event: ProviderEvent | null; kind: "whatsapp" | "call" }) {
  if (!event) return <p className="text-sm text-muted-foreground">No event recorded.</p>;
  const req = event.request;
  let body: string;
  if (kind === "call" && typeof req.body === "object" && "Twiml" in req.body) body = prettyXml(String((req.body as Record<string, unknown>).Twiml));
  else body = typeof req.body === "string" ? req.body : JSON.stringify(req.body, null, 2);
  return (
    <div className="overflow-hidden rounded-xl bg-slate-950 text-slate-100">
      <p className="truncate border-b border-white/10 px-3 py-2 font-mono text-xs">
        <span className="font-semibold text-emerald-300">{req.method}</span> {req.url}
      </p>
      <pre className="max-h-64 overflow-auto p-3 text-xs leading-relaxed break-words whitespace-pre-wrap">{body}</pre>
    </div>
  );
}
