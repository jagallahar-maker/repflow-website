"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LIVE_STATUSES,
  PLAN_TIERS,
  type PlanInterval,
  type PlanTier,
} from "@/lib/coach-plan";
import type { BillingView } from "@/lib/coach-billing-data";
import PlanLimitBanner from "@/components/billing/PlanLimitBanner";
import {
  changeCoachPlan,
  getCoachBillingSetup,
  openCoachBillingPortal,
  startCoachPlan,
} from "@/lib/coach-billing-client";

type Setup = Awaited<ReturnType<typeof getCoachBillingSetup>>;

type Action =
  | { kind: "current"; label: string }
  | { kind: "start" | "switch" | "portal"; label: string }
  | { kind: "off"; label: string; note: string }
  | { kind: "none" };

const day = (ms: number | null) =>
  ms == null
    ? ""
    : new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

function errorText(err: unknown, fallback: string): string {
  return (err as { message?: string })?.message || fallback;
}

/**
 * The Billing tab: the plan in force, client usage, the four plans with a
 * Monthly / Yearly switch, and Manage billing (Stripe's billing page).
 * Starting a plan goes to Stripe Checkout; switching plans happens here,
 * where the client limit is checked (changeCoachPlan); cancelling is in
 * Manage billing. In the sandbox a banner says so, with the test card.
 */
export default function BillingPanel({
  view,
  checkout,
}: {
  view: BillingView;
  checkout: "success" | "canceled" | null;
}) {
  const router = useRouter();
  const { config, plan, activeClients } = view;
  const stripe = plan.stripe;
  const [interval, setInterval_] = useState<PlanInterval>(stripe?.interval ?? "month");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<PlanTier | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);

  useEffect(() => {
    getCoachBillingSetup()
      .then(setSetup)
      .catch(() => null);
  }, []);

  // Back from Checkout: the webhook saves the plan a moment later.
  useEffect(() => {
    if (checkout !== "success" || view.hasOpenStripePlan) return;
    let n = 0;
    const t = window.setInterval(() => {
      n += 1;
      router.refresh();
      if (n >= 6) window.clearInterval(t);
    }, 2000);
    return () => window.clearInterval(t);
  }, [checkout, view.hasOpenStripePlan, router]);

  const origin = () => window.location.origin;

  async function start(tier: PlanTier) {
    setBusy(tier);
    setMessage(null);
    try {
      const { url } = await startCoachPlan({ tier, interval, returnOrigin: origin() });
      window.location.assign(url);
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't open checkout."), error: true });
      setBusy(null);
    }
  }

  async function change(tier: PlanTier) {
    setBusy(tier);
    setMessage(null);
    try {
      const { changed } = await changeCoachPlan({ tier, interval });
      setConfirm(null);
      setMessage({
        text: changed ? `You're on ${config.tiers[tier].name} now.` : "That's already your plan.",
        error: false,
      });
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't change your plan."), error: true });
    } finally {
      setBusy(null);
    }
  }

  async function manage() {
    setBusy("portal");
    setMessage(null);
    try {
      const { url } = await openCoachBillingPortal({ returnOrigin: origin() });
      window.location.assign(url);
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't open billing."), error: true });
      setBusy(null);
    }
  }

  const live = stripe != null && LIVE_STATUSES.includes(stripe.status);
  const canSwitch = stripe != null && (stripe.status === "trialing" || stripe.status === "active");

  function actionFor(t: PlanTier): Action {
    const info = config.tiers[t];
    const tooSmall = activeClients > info.clientLimit;
    if (t === "free") {
      if (plan.tier === "free") return { kind: "current", label: "Current plan" };
      if (view.hasOpenStripePlan) return { kind: "portal", label: "Cancel in Manage billing" };
      return { kind: "none" };
    }
    if (view.hasOpenStripePlan && stripe) {
      if (stripe.tier === t && stripe.interval === interval) {
        return { kind: "current", label: "Current plan" };
      }
      if (!canSwitch) {
        return {
          kind: "off",
          label: `Switch to ${info.name}`,
          note: stripe.status === "past_due" ? "Update your card first" : "Fix your plan in Manage billing first",
        };
      }
      if (tooSmall) {
        return { kind: "off", label: `Switch to ${info.name}`, note: `Too small for your ${activeClients} clients` };
      }
      return { kind: "switch", label: `Switch to ${info.name}` };
    }
    if (plan.source === "comp" && plan.tier === t) {
      return { kind: "current", label: "Included" };
    }
    const label = view.trialAvailable ? `Start ${config.trialDays}-day free trial` : `Choose ${info.name}`;
    if (tooSmall) return { kind: "off", label, note: `Too small for your ${activeClients} clients` };
    return { kind: "start", label };
  }

  const current = config.tiers[plan.tier];
  const over = activeClients > plan.clientLimit;
  const pct = Math.min(100, Math.round((activeClients / Math.max(1, plan.clientLimit)) * 100));

  let status: { text: string; warn: boolean } | null = null;
  if (plan.source === "comp" && plan.comp) {
    status = {
      text: plan.comp.until ? `Included by Repflow until ${day(plan.comp.until)}.` : "Included by Repflow.",
      warn: false,
    };
  } else if (stripe && live) {
    const price = stripe.tier
      ? `${usd(stripe.interval === "year" ? config.tiers[stripe.tier].yearlyUsd : config.tiers[stripe.tier].monthlyUsd)}/${stripe.interval === "year" ? "year" : "month"}`
      : "";
    if (stripe.status === "past_due") {
      status = { text: "Your last payment didn't go through. Update your card in Manage billing.", warn: true };
    } else if (stripe.status === "trialing") {
      status = {
        text: stripe.cancelAtPeriodEnd
          ? `Free trial until ${day(stripe.trialEnd)}. Cancelled: the plan ends then and nothing is charged.`
          : `Free trial until ${day(stripe.trialEnd)}. Then ${price}.`,
        warn: false,
      };
    } else {
      status = {
        text: stripe.cancelAtPeriodEnd
          ? `Cancelled. Your plan runs until ${day(stripe.currentPeriodEnd)}, then moves to Free.`
          : `${price}. Renews ${day(stripe.currentPeriodEnd)}.`,
        warn: false,
      };
    }
  } else if (stripe && stripe.status === "canceled") {
    status = { text: "Your paid plan ended. You're on Free.", warn: false };
  }

  return (
    <div className="space-y-6">
      {setup?.stripeMode === "test" && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          <strong>Sandbox.</strong> Nothing here is charged. Pay with the test card 4242 4242 4242 4242,
          any future expiry date and any CVC.
        </div>
      )}
      {setup && (setup.missing.length > 0 || setup.mismatched.length > 0) && (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          Stripe setup check:
          {setup.missing.length > 0 && <> missing prices {setup.missing.join(", ")}.</>}
          {setup.mismatched.length > 0 && <> prices that don&apos;t match the plans {setup.mismatched.join(", ")}.</>}
        </div>
      )}
      {checkout === "success" && (
        <div className="rounded-2xl border border-[#9EFD06]/40 bg-[#9EFD06]/10 p-4 text-sm text-[#d8ffa0]">
          {view.hasOpenStripePlan ? "You're all set. Thanks!" : "Thanks! Setting up your plan, this takes a few seconds…"}
        </div>
      )}
      {checkout === "canceled" && (
        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-sm text-zinc-300">
          Checkout cancelled. Nothing was charged.
        </div>
      )}
      <PlanLimitBanner limit={view.limit} planName={plan.name} showLink={false} />

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-sm text-zinc-400">Your plan</div>
            <div className="mt-1 text-2xl font-bold">{current.name}</div>
            {status && (
              <p className={`mt-1 text-sm ${status.warn ? "text-red-300" : "text-zinc-400"}`} suppressHydrationWarning>
                {status.text}
              </p>
            )}
          </div>
          {view.hasCustomer && (
            <button
              onClick={manage}
              disabled={busy !== null}
              className="text-sm border border-zinc-700 hover:border-zinc-500 px-3 py-1.5 rounded-full transition disabled:opacity-60"
            >
              {busy === "portal" ? "Opening…" : "Manage billing"}
            </button>
          )}
        </div>
        <div className="mt-5">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-300">
              {activeClients} of {plan.clientLimit} active clients
            </span>
            {over && <span className="text-red-300">Over your plan&apos;s limit</span>}
          </div>
          <div className="mt-2 h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full ${over ? "bg-red-400" : "bg-[#9EFD06]"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            Clients connected to you now. Intake forms and past clients don&apos;t count.
          </p>
        </div>
      </section>

      {message && (
        <div
          role="status"
          className={`rounded-2xl border p-4 text-sm ${
            message.error ? "border-red-500/40 bg-red-500/10 text-red-200" : "border-zinc-700 bg-zinc-900 text-zinc-200"
          }`}
        >
          {message.text}
        </div>
      )}

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="text-lg font-semibold">Plans</h2>
          <div className="flex rounded-full border border-zinc-800 p-1 text-sm" role="group" aria-label="Billing period">
            {(["month", "year"] as const).map((i) => (
              <button
                key={i}
                onClick={() => {
                  setInterval_(i);
                  setConfirm(null);
                }}
                aria-pressed={interval === i}
                className={`px-3 py-1 rounded-full transition ${
                  interval === i ? "bg-white text-black font-semibold" : "text-zinc-400 hover:text-white"
                }`}
              >
                {i === "month" ? "Monthly" : "Yearly · 2 months free"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLAN_TIERS.map((t) => {
            const info = config.tiers[t];
            const a = actionFor(t);
            const amount = interval === "year" ? info.yearlyUsd : info.monthlyUsd;
            const isCurrent = plan.tier === t;
            return (
              <div
                key={t}
                className={`rounded-2xl border p-4 flex flex-col ${
                  isCurrent ? "border-[#9EFD06]/60 bg-[#9EFD06]/5" : "border-zinc-800 bg-zinc-900"
                }`}
              >
                <div className="font-semibold">{info.name}</div>
                <div className="mt-2">
                  <span className="text-2xl font-bold">{usd(amount)}</span>
                  <span className="text-sm text-zinc-400">{t === "free" ? "" : interval === "year" ? " /year" : " /month"}</span>
                </div>
                {t !== "free" && interval === "year" && (
                  <div className="text-xs text-zinc-500">{usd(Math.round((amount / 12) * 100) / 100)}/month</div>
                )}
                <div className="mt-3 text-sm text-zinc-300">
                  Up to {info.clientLimit} active clients
                </div>
                <div className="mt-1 text-sm text-zinc-400">
                  {info.aiDraftsPerMonth} AI drafts a month
                </div>
                <div className="mt-auto pt-4">
                  {a.kind === "current" && (
                    <div className="text-sm text-[#9EFD06] font-semibold">{a.label}</div>
                  )}
                  {a.kind === "off" && (
                    <>
                      <button disabled className="w-full text-sm bg-zinc-800 text-zinc-500 px-3 py-2 rounded-full">
                        {a.label}
                      </button>
                      <div className="mt-1 text-xs text-zinc-500">{a.note}</div>
                    </>
                  )}
                  {a.kind === "portal" && (
                    <button
                      onClick={manage}
                      disabled={busy !== null}
                      className="w-full text-sm border border-zinc-700 hover:border-zinc-500 px-3 py-2 rounded-full transition disabled:opacity-60"
                    >
                      {a.label}
                    </button>
                  )}
                  {a.kind === "start" && (
                    <button
                      onClick={() => start(t)}
                      disabled={busy !== null}
                      className="w-full text-sm bg-[#9EFD06] text-black font-semibold px-3 py-2 rounded-full transition disabled:opacity-60"
                    >
                      {busy === t ? "Opening checkout…" : a.label}
                    </button>
                  )}
                  {a.kind === "switch" &&
                    (confirm === t ? (
                      <div className="space-y-2">
                        <p className="text-xs text-zinc-400">
                          {stripe?.status === "trialing"
                            ? `Your trial continues. ${info.name}'s price applies when it ends.`
                            : "The difference is prorated on your next invoice."}
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => change(t)}
                            disabled={busy !== null}
                            className="flex-1 text-sm bg-white text-black font-semibold px-3 py-2 rounded-full transition disabled:opacity-60"
                          >
                            {busy === t ? "Switching…" : "Confirm"}
                          </button>
                          <button
                            onClick={() => setConfirm(null)}
                            disabled={busy !== null}
                            className="text-sm text-zinc-400 hover:text-white px-3 py-2"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirm(t)}
                        disabled={busy !== null}
                        className="w-full text-sm border border-zinc-700 hover:border-zinc-500 px-3 py-2 rounded-full transition disabled:opacity-60"
                      >
                        {a.label}
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-zinc-500">
          Prices in US dollars. A free trial is once per coach and needs a card; nothing is charged until it
          ends, and you can cancel before then in Manage billing. Cancelling keeps your plan until the end of
          the period you paid for, then you&apos;re on Free.
        </p>
      </section>
    </div>
  );
}
