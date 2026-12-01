"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { billingStatusLabel, clientPlanPrice } from "@/lib/coach-plan";
import type { ClientBillingView, ClientPlanView } from "@/lib/coach-billing-data";
import { cancelClientBilling, revokePaymentLink, sendPaymentLink } from "@/lib/coach-billing-client";

const TONE: Record<string, string> = {
  good: "border-[#9EFD06]/50 bg-[#9EFD06]/10 text-[#d8ffa0]",
  warn: "border-amber-500/50 bg-amber-500/10 text-amber-200",
  bad: "border-red-500/50 bg-red-500/10 text-red-200",
  plain: "border-zinc-700 text-zinc-300",
};

const day = (ms: number | null) =>
  ms == null ? "" : new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function errorText(err: unknown, fallback: string): string {
  return (err as { message?: string })?.message || fallback;
}

/**
 * A client's Payments section (their page; coach payments step 4): send a
 * plan's payment link by email (or copy it), see whether they pay, and
 * stop monthly payments at the end of the paid period. Links reach the
 * client by email only; nothing about payments is shown in the app.
 */
export default function ClientBillingPanel({
  clientId,
  clientName,
  billing,
  plans,
  ready,
}: {
  clientId: string;
  clientName: string;
  billing: ClientBillingView;
  plans: ClientPlanView[];
  ready: boolean;
}) {
  const router = useRouter();
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const label = billingStatusLabel(billing.status);

  async function send(email: boolean) {
    if (!planId) return;
    setBusy(email ? "email" : "copy");
    setMessage(null);
    try {
      const { url } = await sendPaymentLink({ clientId, planId, sendEmail: email });
      if (email) {
        setMessage({ text: `Emailed ${clientName} a payment link.`, error: false });
      } else {
        try {
          await navigator.clipboard.writeText(url);
          setMessage({ text: "Link copied. Send it by email or text, not in Repflow messages.", error: false });
        } catch {
          setMessage({ text: `Link: ${url}`, error: false });
        }
      }
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't make the link."), error: true });
    } finally {
      setBusy(null);
    }
  }

  async function revoke() {
    setBusy("revoke");
    setMessage(null);
    try {
      await revokePaymentLink({ clientId });
      setMessage({ text: "Link turned off.", error: false });
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't turn the link off."), error: true });
    } finally {
      setBusy(null);
    }
  }

  async function stop() {
    setBusy("stop");
    setMessage(null);
    try {
      await cancelClientBilling({ clientId });
      setConfirmStop(false);
      setMessage({ text: `${clientName}'s payments stop after the period they've paid for.`, error: false });
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't stop the payments."), error: true });
    } finally {
      setBusy(null);
    }
  }

  if (!ready) {
    return (
      <p className="text-sm text-zinc-400">
        To get paid by {clientName}, set up payments in{" "}
        <Link href="/billing" className="underline underline-offset-2 hover:text-white">
          Billing
        </Link>
        .
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {label && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className={`text-xs px-2.5 py-1 rounded-full border ${TONE[label.tone]}`}>{label.label}</span>
          {billing.planName && (
            <span className="text-zinc-300">
              {billing.planName}
              {billing.price ? ` · ${billing.price}` : ""}
            </span>
          )}
        </div>
      )}
      <div className="text-xs text-zinc-500 space-y-0.5" suppressHydrationWarning>
        {billing.status === "active" && billing.monthly && billing.currentPeriodEnd && (
          <div>Next payment {day(billing.currentPeriodEnd)}</div>
        )}
        {billing.status === "canceling" && billing.currentPeriodEnd && (
          <div>Payments stop after {day(billing.currentPeriodEnd)}</div>
        )}
        {billing.lastPaidAt && <div>Last paid {day(billing.lastPaidAt)}</div>}
        {billing.status === "past_due" && billing.lastFailedAt && (
          <div className="text-red-300">
            A payment failed on {day(billing.lastFailedAt)}. Stripe is retrying; {clientName} was emailed a link to
            update their card. Coaching isn&apos;t affected.
          </div>
        )}
      </div>

      {billing.hasSubscription ? (
        billing.status === "canceling" ? null : confirmStop ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-zinc-300">
              Stop after the period they&apos;ve paid for? No refund; nothing more is charged.
            </span>
            <button
              onClick={stop}
              disabled={busy !== null}
              className="text-sm bg-white text-black font-semibold px-3 py-1.5 rounded-full disabled:opacity-60"
            >
              {busy === "stop" ? "Stopping…" : "Stop payments"}
            </button>
            <button onClick={() => setConfirmStop(false)} className="text-sm text-zinc-400 hover:text-white px-2">
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmStop(true)}
            className="text-sm border border-zinc-700 hover:border-zinc-500 px-3 py-1.5 rounded-full"
          >
            Stop after this period
          </button>
        )
      ) : plans.length === 0 ? (
        <p className="text-sm text-zinc-400">
          Add a client plan in{" "}
          <Link href="/billing" className="underline underline-offset-2 hover:text-white">
            Billing
          </Link>{" "}
          first.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
            aria-label="Plan"
            className="bg-black border border-zinc-700 rounded-lg px-3 py-1.5 text-sm"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {clientPlanPrice(p.amountCents, p.interval)}
              </option>
            ))}
          </select>
          <button
            onClick={() => send(true)}
            disabled={busy !== null || !planId}
            className="text-sm bg-[#9EFD06] text-black font-semibold px-3 py-1.5 rounded-full disabled:opacity-60"
          >
            {busy === "email" ? "Sending…" : "Email payment link"}
          </button>
          <button
            onClick={() => send(false)}
            disabled={busy !== null || !planId}
            className="text-sm border border-zinc-700 hover:border-zinc-500 px-3 py-1.5 rounded-full disabled:opacity-60"
          >
            {busy === "copy" ? "Copying…" : "Copy link"}
          </button>
          {billing.hasLink && (
            <button onClick={revoke} disabled={busy !== null} className="text-sm text-zinc-500 hover:text-white px-2">
              {busy === "revoke" ? "Turning off…" : "Turn off link"}
            </button>
          )}
        </div>
      )}

      {message && (
        <p role="status" className={`text-sm ${message.error ? "text-red-300" : "text-zinc-300"}`}>
          {message.text}
        </p>
      )}
      <p className="text-xs text-zinc-600">
        Payment links go to {clientName} by email, never in the Repflow app. Refunds and immediate cancels are in your
        Stripe Dashboard.
      </p>
    </div>
  );
}
