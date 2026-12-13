"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  Loader2,
  MessageCircle,
  Mic,
  Phone,
  PhoneCall,
  ShieldCheck,
  X,
} from "lucide-react";
import { PageTransition, PressSpring, StaggerItem, StaggerList } from "@/components/ui/motion-primitives";
import { VerificationCells } from "@/components/pages/family-integrations/verification-cells";
import { familySeed } from "@/lib/family/view-model";
import { useAppState } from "@/lib/client/use-app-state";
import { cn } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:shadow-focus";

type ChannelStatus = "connected" | "attention";

function maskPhone(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  const ten = digits.length >= 10 ? digits.slice(-10) : digits.padStart(10, "0");
  return `+91 ${ten.slice(0, 2)}••• ••${ten.slice(8)}`;
}

function displayMasked(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  if (raw.startsWith("+91") && raw.length >= 13) return maskPhone(raw);
  return raw;
}

function StatusPill({ status }: { status: ChannelStatus }) {
  if (status === "connected") {
    return (
      <span className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-neem/25 bg-neem-50 px-3 py-1 text-caption font-semibold text-neem-700">
        <CheckCircle2 className="size-4 shrink-0" strokeWidth={2} aria-hidden />
        Connected
      </span>
    );
  }
  return (
    <span className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-dhoop/50 bg-dhoop-100 px-3 py-1 text-caption font-semibold text-ink-2">
      <AlertCircle className="size-4 shrink-0 text-dhoop" strokeWidth={2} aria-hidden />
      Needs attention
    </span>
  );
}

function CardShell({
  title,
  status,
  children,
  className,
}: {
  title: string;
  status: ChannelStatus;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "min-w-0 rounded-card border border-rule bg-sheet p-5 shadow-warm sm:p-6",
        status === "attention" && "border-dhoop/40 bg-sheet",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3 gap-y-2">
        <h2 className="font-display text-title font-semibold text-ink">{title}</h2>
        <StatusPill status={status} />
      </header>
      <div className="mt-4 min-w-0 space-y-4">{children}</div>
    </article>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-caption text-ink-3">{label}</p>
      <p className="mt-0.5 font-mono text-body font-medium tabular-nums text-ink">{value}</p>
    </div>
  );
}

type ConfirmKind = "ring" | "whatsapp" | null;

function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();
  const descId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-md rounded-card border border-rule bg-sheet p-6 shadow-warm"
      >
        <h3 id={titleId} className="font-display text-title font-semibold text-ink">
          {title}
        </h3>
        <p id={descId} className="mt-2 text-body text-ink-2">
          {body}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className={`min-h-11 rounded-btn border border-rule bg-paper px-5 text-body font-semibold text-ink-2 hover:bg-paper-2 disabled:opacity-50 ${focusRing}`}
          >
            Cancel
          </button>
          <PressSpring
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-btn bg-terracotta px-5 text-body font-bold text-sheet hover:bg-terracotta-dark disabled:opacity-50 ${focusRing}`}
          >
            {busy ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden />
                Working…
              </>
            ) : (
              confirmLabel
            )}
          </PressSpring>
        </div>
      </div>
    </div>
  );
}

export function ChannelCards() {
  const { data, loading, error, refresh } = useAppState();

  const elderPhone = displayMasked(data?.elder?.phone, "+91 98••• ••210");
  const familyPhone = displayMasked(data?.elder?.familyWhatsapp, "+91 99••• ••847");
  const elderName = data?.elder ? familySeed.elder.salutation : familySeed.elder.salutation;
  const sonName = familySeed.son.name;

  const [waStatus, setWaStatus] = useState<ChannelStatus>("attention");
  const [otp, setOtp] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(42);
  const [backupMode, setBackupMode] = useState<"sms" | "call">("sms");

  const [confirm, setConfirm] = useState<ConfirmKind>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [lastRing, setLastRing] = useState("7:15 AM today");
  const [lastWa, setLastWa] = useState("Today 7:26 · delivered");

  const liveRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (!toast) return;
    liveRegionRef.current?.focus();
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const runConfirm = useCallback(async () => {
    if (!confirm) return;
    setConfirmBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    setConfirmBusy(false);
    setConfirm(null);
    if (confirm === "ring") {
      setLastRing("Just now · test ring logged");
      setToast("Test ring queued. Papa ji's phone should ring shortly.");
    } else {
      setLastWa("Just now · test update sent");
      setToast("Test WhatsApp update sent to Rohit.");
    }
  }, [confirm]);

  const verifyOtp = useCallback(
    async (code: string) => {
      setOtpBusy(true);
      setOtpError(null);
      await new Promise((r) => setTimeout(r, 700));
      if (code === "123456" || code.length === 6) {
        setWaStatus("connected");
        setOtp("");
        setToast("WhatsApp number verified for Rohit.");
      } else {
        setOtpError("That code didn't match. Try again or request a new one.");
      }
      setOtpBusy(false);
    },
    [],
  );

  const resendCode = useCallback(() => {
    setResendIn(42);
    setOtp("");
    setOtpError(null);
    setToast("New verification code sent on WhatsApp.");
  }, []);

  const checklistDone = waStatus === "connected";

  if (loading && !data) {
    return (
      <LoadingChannels />
    );
  }

  if (error && !data) {
    return (
      <PageTransition>
        <div
          className="rounded-card border border-rule bg-sheet p-6 text-center shadow-warm"
          role="alert"
        >
          <p className="font-display text-title font-semibold text-ink">Couldn&apos;t load channels</p>
          <p className="mt-2 text-body text-ink-2">
            Check your connection and try again. Your morning call settings are unchanged.
          </p>
          <PressSpring
            type="button"
            onClick={() => void refresh()}
            className={`mt-5 min-h-11 rounded-btn bg-terracotta px-6 font-bold text-sheet hover:bg-terracotta-dark ${focusRing}`}
          >
            Try again
          </PressSpring>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div ref={liveRegionRef} tabIndex={-1} className="sr-only" aria-live="polite" aria-atomic="true">
        {toast}
      </div>

      <nav aria-label="Breadcrumb" className="mb-4 min-w-0">
        <ol className="flex flex-wrap items-center gap-1 text-caption text-ink-3">
          <li>
            <Link href="/family/settings" className={`min-h-11 inline-flex items-center rounded-btn text-ink-2 hover:text-terracotta ${focusRing}`}>
              Settings
            </Link>
          </li>
          <li aria-hidden className="text-ink-3">
            <ChevronRight className="inline size-4" />
          </li>
          <li className="font-medium text-ink" aria-current="page">
            Call &amp; WhatsApp channels
          </li>
        </ol>
      </nav>

      <header className="mb-8 min-w-0">
        <h1 className="font-display text-h3 font-semibold text-ink sm:text-h2">Call &amp; WhatsApp channels</h1>
        <p className="mt-2 max-w-2xl text-body text-ink-2">
          How Sahara reaches {elderName} each morning and sends updates to {sonName}. Numbers stay private on your
          account.
        </p>
      </header>

      <StaggerList className="grid min-w-0 gap-5">
        <StaggerItem>
          <CardShell title="Morning phone call" status="connected">
            <MetaRow label={`${elderName}'s phone`} value={elderPhone} />
            <MetaRow label="Last successful call" value={lastRing} />
            <p className="text-caption text-ink-3">
              Sahara rings this number at {familySeed.callTime} IST on keypad phones and smartphones.
            </p>
            <PressSpring
              type="button"
              onClick={() => setConfirm("ring")}
              className={`inline-flex min-h-11 items-center gap-2 rounded-btn border border-rule bg-paper px-4 text-body font-semibold text-ink hover:border-terracotta/30 hover:bg-terracotta-50 ${focusRing}`}
            >
              <Phone className="size-5 text-terracotta" strokeWidth={1.75} aria-hidden />
              Ring {elderName}&apos;s phone now
            </PressSpring>
          </CardShell>
        </StaggerItem>

        <StaggerItem>
          <CardShell title="WhatsApp updates to Rohit" status={waStatus}>
            <div className="flex flex-wrap items-center gap-2">
              <MetaRow label="Rohit's WhatsApp" value={familyPhone} />
              {waStatus === "connected" ? (
                <span className="inline-flex items-center gap-1 text-caption font-semibold text-neem-700">
                  <ShieldCheck className="size-4" aria-hidden />
                  Verified
                </span>
              ) : null}
            </div>
            {waStatus === "connected" ? (
              <>
                <MetaRow label="Last delivered update" value={lastWa} />
                <PressSpring
                  type="button"
                  onClick={() => setConfirm("whatsapp")}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-btn border border-rule bg-paper px-4 text-body font-semibold text-ink hover:border-wa-header/30 hover:bg-neem-50 ${focusRing}`}
                >
                  <MessageCircle className="size-5 text-wa-header" strokeWidth={1.75} aria-hidden />
                  Send a test update
                </PressSpring>
              </>
            ) : (
              <div className="rounded-tile border border-dhoop/40 bg-dhoop-100/60 p-4">
                <p className="text-body font-semibold text-ink">
                  WhatsApp couldn&apos;t verify this number — send a new code
                </p>
                <p className="mt-1 text-caption text-ink-2">
                  Make sure this number is on WhatsApp and can receive messages from Sahara.
                </p>
                <p className="mt-3 text-caption text-ink-3">
                  Enter the six-digit code from WhatsApp. Paste works across all boxes.
                </p>
                <div className="mt-4">
                  <VerificationCells
                    value={otp}
                    onChange={setOtp}
                    disabled={otpBusy}
                    invalid={Boolean(otpError)}
                    onComplete={(code) => void verifyOtp(code)}
                  />
                </div>
                {otpError ? (
                  <p className="mt-3 text-caption text-laal" role="alert">
                    {otpError}
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <PressSpring
                    type="button"
                    disabled={otpBusy || otp.replace(/\D/g, "").length !== 6}
                    onClick={() => void verifyOtp(otp)}
                    className={`min-h-11 rounded-btn bg-terracotta px-4 text-caption font-bold text-sheet hover:bg-terracotta-dark disabled:opacity-50 ${focusRing}`}
                  >
                    {otpBusy ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                        Verifying…
                      </span>
                    ) : (
                      "Verify number"
                    )}
                  </PressSpring>
                  {resendIn > 0 ? (
                    <span className="font-mono text-caption tabular-nums text-ink-2">
                      Resend in{" "}
                      <span className="font-semibold text-terracotta">
                        {Math.floor(resendIn / 60)}:{String(resendIn % 60).padStart(2, "0")}
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={otpBusy}
                      onClick={resendCode}
                      className={`min-h-11 px-2 text-caption font-bold text-terracotta hover:text-terracotta-dark disabled:opacity-50 ${focusRing} rounded-btn`}
                    >
                      Resend code on WhatsApp
                    </button>
                  )}
                </div>
              </div>
            )}
          </CardShell>
        </StaggerItem>

        <StaggerItem>
          <CardShell title="Backup if WhatsApp fails" status="connected">
            <p className="text-body text-ink-2">
              If WhatsApp cannot deliver, Sahara can reach Rohit another way.
            </p>
            <fieldset>
              <legend className="sr-only">Choose backup channel</legend>
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                {(
                  [
                    { id: "sms" as const, label: "SMS to Rohit", icon: MessageCircle },
                    { id: "call" as const, label: "Phone call to Rohit", icon: PhoneCall },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const selected = backupMode === id;
                  return (
                    <label
                      key={id}
                      className={cn(
                        "flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-tile border px-4 py-3 transition-colors",
                        selected
                          ? "border-terracotta bg-terracotta-50 shadow-[inset_0_0_0_1px_rgba(185,71,27,.15)]"
                          : "border-rule bg-paper hover:border-ink-3/30",
                      )}
                    >
                      <input
                        type="radio"
                        name="backup-channel"
                        value={id}
                        checked={selected}
                        onChange={() => setBackupMode(id)}
                        className="sr-only"
                      />
                      <Icon className="size-5 shrink-0 text-ink-2" strokeWidth={1.75} aria-hidden />
                      <span className="text-body font-semibold text-ink">{label}</span>
                      {selected ? <Check className="ml-auto size-5 text-terracotta" aria-hidden /> : null}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <MetaRow
              label="Backup number"
              value={displayMasked(data?.elder?.familyWhatsapp, familyPhone)}
            />
          </CardShell>
        </StaggerItem>

        <StaggerItem>
          <CardShell title="Voice notes" status="connected">
            <p className="text-body text-ink-2">
              Rohit can dictate a short note in the family app. Sahara may read an approved line to {elderName} on the
              morning call.
            </p>
            <MetaRow label="Last note used on a call" value="Sat · “Same time tomorrow, 7:15 AM”" />
            <Link
              href="/family"
              className={`inline-flex min-h-11 items-center gap-2 rounded-btn text-body font-semibold text-terracotta hover:text-terracotta-dark ${focusRing}`}
            >
              <Mic className="size-5" strokeWidth={1.75} aria-hidden />
              Record a note on Overview
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </CardShell>
        </StaggerItem>

        <StaggerItem>
          <section
            className="rounded-card border border-rule bg-paper-2/80 p-5 sm:p-6"
            aria-labelledby="tomorrow-checklist"
          >
            <h2 id="tomorrow-checklist" className="font-display text-title font-semibold text-ink">
              Everything Papa ji needs for tomorrow morning
            </h2>
            <ul className="mt-4 space-y-3">
              {[
                { done: true, text: `Morning call scheduled · ${familySeed.callTime} IST` },
                { done: checklistDone, text: "WhatsApp updates verified for Rohit" },
                { done: true, text: `${elderName}'s phone saved and reachable` },
              ].map((item) => (
                <li key={item.text} className="flex min-h-11 items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-pill border",
                      item.done
                        ? "border-neem/30 bg-neem-50 text-neem-700"
                        : "border-dhoop/50 bg-dhoop-100 text-ink-3",
                    )}
                    aria-hidden
                  >
                    {item.done ? <Check className="size-4" strokeWidth={2.5} /> : <X className="size-4" />}
                  </span>
                  <span className={cn("text-body", item.done ? "text-ink" : "text-ink-2")}>{item.text}</span>
                </li>
              ))}
            </ul>
            {!checklistDone ? (
              <p className="mt-3 text-caption text-ink-3">
                Verify WhatsApp above so Rohit receives tomorrow&apos;s summary without delay.
              </p>
            ) : (
              <p className="mt-3 text-caption font-medium text-neem-700">All set for tomorrow morning.</p>
            )}
          </section>
        </StaggerItem>
      </StaggerList>

      <ConfirmDialog
        open={confirm === "ring"}
        title={`Ring ${elderName}'s phone?`}
        body="Sahara will place a short test ring to confirm the line is working. Papa ji may answer — let him know it's a test."
        confirmLabel="Ring now"
        busy={confirmBusy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void runConfirm()}
      />
      <ConfirmDialog
        open={confirm === "whatsapp"}
        title="Send a test WhatsApp update?"
        body="Sahara will send one sample morning summary to Rohit's WhatsApp. It won't change Papa ji's exercise plan."
        confirmLabel="Send test update"
        busy={confirmBusy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void runConfirm()}
      />

      {toast ? (
        <div
          className="fixed bottom-6 left-1/2 z-40 w-[min(100%-2rem,24rem)] -translate-x-1/2 rounded-tile border border-rule bg-sheet px-4 py-3 text-body text-ink shadow-warm"
          role="status"
        >
          {toast}
        </div>
      ) : null}
    </PageTransition>
  );
}

function LoadingChannels() {
  return (
    <PageTransition>
      <div className="animate-pulse space-y-5" aria-busy="true" aria-label="Loading channels">
        <div className="h-4 w-48 rounded bg-rule" />
        <div className="h-10 w-3/4 max-w-md rounded bg-rule" />
        <div className="h-24 rounded-card bg-rule" />
        <div className="h-40 rounded-card bg-rule" />
      </div>
    </PageTransition>
  );
}
