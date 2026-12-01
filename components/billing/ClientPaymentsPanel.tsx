"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CLIENT_PLAN_LIMITS,
  clientPlanPrice,
  parseClientPlan,
  STRIPE_CONNECTED_ACCOUNT_AGREEMENT_URL,
  type ClientPlanInterval,
} from "@/lib/coach-plan";
import type { ClientPlanView, PaymentsView } from "@/lib/coach-billing-data";
import {
  archiveClientPlan,
  refreshPaymentsStatus,
  saveClientPlan,
  startPaymentsSetup,
} from "@/lib/coach-billing-client";

const STATUS_PILL: Record<string, { label: string; cls: string }> = {
  not_started: { label: "Not started", cls: "border-zinc-700 text-zinc-300" },
  pending: { label: "Pending", cls: "border-amber-500/50 bg-amber-500/10 text-amber-200" },
  ready: { label: "Ready", cls: "border-[#9EFD06]/50 bg-[#9EFD06]/10 text-[#d8ffa0]" },
  needs_info: { label: "Needs info", cls: "border-red-500/50 bg-red-500/10 text-red-200" },
};

function errorText(err: unknown, fallback: string): string {
  return (err as { message?: string })?.message || fallback;
}

/** "150" or "150.5" (dollars typed by the coach) → cents, or NaN. */
function centsOf(text: string): number {
  const t = text.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Math.round(parseFloat(t) * 100);
}

/**
 * Billing → Get paid by clients (coach payments step 3): the payments
 * agreement, Stripe onboarding and status, and the coach's client plans.
 * Clients pay on Stripe through links the coach emails them (each
 * client's page); nothing about payments is ever shown in the iOS app.
 */
export default function ClientPaymentsPanel({
  view,
  connectParam,
}: {
  view: PaymentsView;
  connectParam: "return" | "refresh" | null;
}) {
  const router = useRouter();
  const { status } = view;
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [editing, setEditing] = useState<ClientPlanView | "new" | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [interval, setInterval_] = useState<ClientPlanInterval>("month");

  // Back from Stripe's onboarding, or still waiting on Stripe: re-read the
  // account once so the status is current.
  useEffect(() => {
    if (connectParam !== "return" && status.status !== "pending" && status.status !== "needs_info") return;
    refreshPaymentsStatus()
      .then(() => router.refresh())
      .catch(() => null);
    // Once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function setup(acceptTerms: boolean) {
    setBusy("setup");
    setMessage(null);
    try {
      const { url } = await startPaymentsSetup({ acceptTerms, returnOrigin: window.location.origin });
      window.location.assign(url);
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't open Stripe."), error: true });
      setBusy(null);
    }
  }

  async function checkStatus() {
    setBusy("status");
    setMessage(null);
    try {
      await refreshPaymentsStatus();
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't check with Stripe."), error: true });
    } finally {
      setBusy(null);
    }
  }

  function edit(plan: ClientPlanView | "new") {
    setEditing(plan);
    setMessage(null);
    if (plan === "new") {
      setName("");
      setPrice("");
      setInterval_("month");
    } else {
      setName(plan.name);
      setPrice(String(plan.amountCents / 100));
      setInterval_(plan.interval);
    }
  }

  async function savePlan() {
    const amountCents = centsOf(price);
    const parsed = parseClientPlan({ name, amountCents, interval });
    if (!parsed.ok) {
      setMessage({ text: parsed.message, error: true });
      return;
    }
    setBusy("plan");
    setMessage(null);
    try {
      await saveClientPlan({
        ...(editing && editing !== "new" ? { planId: editing.id } : {}),
        ...parsed.plan,
      });
      setEditing(null);
      setMessage({ text: "Plan saved.", error: false });
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't save the plan."), error: true });
    } finally {
      setBusy(null);
    }
  }

  async function archive(plan: ClientPlanView) {
    setBusy(plan.id);
    setMessage(null);
    try {
      await archiveClientPlan({ planId: plan.id });
      setMessage({ text: `${plan.name} archived. Clients already paying for it keep paying.`, error: false });
      router.refresh();
    } catch (err) {
      setMessage({ text: errorText(err, "Couldn't archive the plan."), error: true });
    } finally {
      setBusy(null);
    }
  }

  const pill = STATUS_PILL[status.status];
  const active = view.plans.filter((p) => p.active);
  const archived = view.plans.filter((p) => !p.active);

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Get paid by clients</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Clients pay you on Stripe, through a link you email them. Never in the Repflow app.
          </p>
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full border ${pill.cls}`}>{pill.label}</span>
      </div>

      <p className="mt-3 text-sm text-zinc-300">{status.message}</p>
      {status.status === "needs_info" && view.requirementsDue.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm text-zinc-400">
          {view.requirementsDue.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}

      {connectParam === "refresh" && status.status !== "ready" && (
        <p className="mt-2 text-sm text-amber-200">That Stripe link expired. Continue setup to get a new one.</p>
      )}

      {status.status === "not_started" && !status.termsAccepted && (
        <div className="mt-4 rounded-xl border border-zinc-800 bg-black/40 p-4">
          <div className="text-sm font-semibold">Payments agreement</div>
          <ul className="mt-2 list-disc pl-5 space-y-1 text-sm text-zinc-300">
            {view.terms.map((t) => (
              <li key={t}>
                {t.includes("Connected Account Agreement") ? (
                  <>
                    Your Stripe account is covered by Stripe&apos;s{" "}
                    <a
                      href={STRIPE_CONNECTED_ACCOUNT_AGREEMENT_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      Connected Account Agreement
                    </a>
                    .
                  </>
                ) : (
                  t
                )}
              </li>
            ))}
          </ul>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />I agree
          </label>
          <button
            onClick={() => setup(true)}
            disabled={!agreed || busy !== null}
            className="mt-3 text-sm bg-[#9EFD06] text-black font-semibold px-4 py-2 rounded-full disabled:opacity-50"
          >
            {busy === "setup" ? "Opening Stripe…" : "Agree and set up payments"}
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {status.status === "not_started" && status.termsAccepted && (
          <button
            onClick={() => setup(false)}
            disabled={busy !== null}
            className="text-sm bg-[#9EFD06] text-black font-semibold px-4 py-2 rounded-full disabled:opacity-60"
          >
            {busy === "setup" ? "Opening Stripe…" : "Set up payments"}
          </button>
        )}
        {(status.status === "pending" || status.status === "needs_info") && (
          <button
            onClick={() => setup(false)}
            disabled={busy !== null}
            className="text-sm bg-[#9EFD06] text-black font-semibold px-4 py-2 rounded-full disabled:opacity-60"
          >
            {busy === "setup" ? "Opening Stripe…" : "Continue setup"}
          </button>
        )}
        {status.status === "ready" && (
          <a
            href="https://dashboard.stripe.com"
            target="_blank"
            rel="noreferrer"
            className="text-sm border border-zinc-700 hover:border-zinc-500 px-4 py-2 rounded-full"
          >
            Open your Stripe Dashboard
          </a>
        )}
        {status.status !== "not_started" && (
          <button
            onClick={checkStatus}
            disabled={busy !== null}
            className="text-sm text-zinc-400 hover:text-white px-3 py-2 disabled:opacity-60"
          >
            {busy === "status" ? "Checking…" : "Check status"}
          </button>
        )}
      </div>

      <p className="mt-4 text-xs text-zinc-500">
        Repflow&apos;s fee on your client payments is {view.feePercent}% on your plan ({view.feeText}), on top of
        Stripe&apos;s own fees, and only on payments that go through. Refunds, disputes and receipts are in your Stripe
        Dashboard.
      </p>

      {message && (
        <div
          role="status"
          className={`mt-4 rounded-xl border p-3 text-sm ${
            message.error ? "border-red-500/40 bg-red-500/10 text-red-200" : "border-zinc-700 bg-black/40 text-zinc-200"
          }`}
        >
          {message.text}
        </div>
      )}

      {status.status !== "not_started" && (
        <div className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">Client plans</h3>
            {editing === null && active.length < CLIENT_PLAN_LIMITS.maxActive && (
              <button onClick={() => edit("new")} className="text-sm text-[#9EFD06] hover:underline">
                + New plan
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            In US dollars, monthly or one-time. Changing or archiving a plan never changes what clients already paying
            pay.
          </p>

          {editing !== null && (
            <div className="mt-3 rounded-xl border border-zinc-800 bg-black/40 p-4 grid gap-3 sm:grid-cols-[1fr_8rem_9rem]">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={CLIENT_PLAN_LIMITS.nameMax}
                placeholder="Monthly coaching"
                aria-label="Plan name"
                className="bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm"
              />
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                placeholder="150"
                aria-label="Price in US dollars"
                className="bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={interval}
                onChange={(e) => setInterval_(e.target.value as ClientPlanInterval)}
                aria-label="Billing"
                className="bg-black border border-zinc-700 rounded-lg px-3 py-2 text-sm"
              >
                <option value="month">Monthly</option>
                <option value="once">One-time</option>
              </select>
              <div className="sm:col-span-3 flex gap-2">
                <button
                  onClick={savePlan}
                  disabled={busy !== null}
                  className="text-sm bg-white text-black font-semibold px-4 py-2 rounded-full disabled:opacity-60"
                >
                  {busy === "plan" ? "Saving…" : "Save plan"}
                </button>
                <button
                  onClick={() => setEditing(null)}
                  disabled={busy !== null}
                  className="text-sm text-zinc-400 hover:text-white px-3 py-2"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {active.length === 0 && editing === null ? (
            <p className="mt-3 text-sm text-zinc-500">No plans yet. Add one, then send it from a client&apos;s page.</p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-800">
              {active.map((p) => (
                <li key={p.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm">{p.name}</div>
                    <div className="text-xs text-zinc-400">{clientPlanPrice(p.amountCents, p.interval)}</div>
                  </div>
                  <div className="flex gap-3 text-sm">
                    <button onClick={() => edit(p)} disabled={busy !== null} className="text-zinc-300 hover:text-white">
                      Edit
                    </button>
                    <button onClick={() => archive(p)} disabled={busy !== null} className="text-zinc-500 hover:text-white">
                      {busy === p.id ? "Archiving…" : "Archive"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {archived.length > 0 && (
            <p className="mt-2 text-xs text-zinc-600">Archived: {archived.map((p) => p.name).join(", ")}</p>
          )}
        </div>
      )}
    </section>
  );
}
