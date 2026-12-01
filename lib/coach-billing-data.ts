import { adminDb } from "@/lib/firebase-admin";
import {
  billingOpenFor,
  clientPlanPrice,
  connectStatusOf,
  effectivePlan,
  feeText,
  mergeBillingConfig,
  millisOf,
  OPEN_STATUSES,
  overLimitState,
  paymentsTerms,
  type BillingConfig,
  type ClientBillingStatus,
  type ClientPlanInterval,
  type EffectivePlan,
  type OverLimitState,
} from "@/lib/coach-plan";

/**
 * Coach plans for the portal's Billing tab (Admin SDK, after requireCoach).
 * The rules are website/lib/coach-plan.ts, an identical copy of
 * functions/src/billing/coachPlan.ts. Plans are written only by the
 * functions (startCoachPlan, changeCoachPlan, stripeWebhook).
 *
 * Who sees the tab: billingOpenFor(coachId, config/billing): the coaches in
 * previewCoachIds (default ["justin"]) until config/billing.openToAllCoaches
 * is set to true, the one switch that opens it to every coach. The
 * functions check the same thing.
 */

let cache: { at: number; config: BillingConfig } | null = null;

/** config/billing merged over the defaults, cached for 60 s. */
export async function getBillingConfig(): Promise<BillingConfig> {
  if (cache && Date.now() - cache.at < 60_000) return cache.config;
  const snap = await adminDb.doc("config/billing").get();
  const config = mergeBillingConfig(snap.exists ? snap.data() : null);
  cache = { at: Date.now(), config };
  return config;
}

/** Whether this coach sees the Billing tab. */
export async function isBillingOpen(coachId: string): Promise<boolean> {
  try {
    return billingOpenFor(coachId, await getBillingConfig());
  } catch {
    // A failed config read never breaks the portal; the tab just hides.
    return false;
  }
}

export type BillingView = {
  config: BillingConfig;
  plan: EffectivePlan;
  activeClients: number;
  /** The 30-day trial is still available (one per coach). */
  trialAvailable: boolean;
  /** There is (or was) a Stripe subscription to manage or change. */
  hasOpenStripePlan: boolean;
  hasCustomer: boolean;
  /** Full / over the limit / paused (client limits, step 2). */
  limit: OverLimitState;
  now: number;
};

/** Everything the Billing tab shows. */
export async function getBillingView(coachId: string): Promise<BillingView> {
  const ref = adminDb.collection("coaches").doc(coachId);
  const [config, snap, active] = await Promise.all([
    getBillingConfig(),
    ref.get(),
    ref.collection("clients").where("status", "==", "active").count().get(),
  ]);
  const data = snap.data() ?? {};
  const now = Date.now();
  const plan = effectivePlan(data, config, now);
  const activeClients = active.data().count;
  return {
    config,
    plan,
    activeClients,
    trialAvailable: data.trialUsedAt == null && config.trialDays > 0,
    hasOpenStripePlan: plan.stripe != null && OPEN_STATUSES.includes(plan.stripe.status),
    hasCustomer: typeof data.stripeCustomerId === "string",
    limit: overLimitState(coachId, data, activeClients, config, now),
    now,
  };
}

// --- Client payments (steps 3 and 4) -------------------------------------------

export type ClientPlanView = {
  id: string;
  name: string;
  amountCents: number;
  interval: ClientPlanInterval;
  active: boolean;
};

/** The coach's client plans, newest first (archived ones last). */
async function clientPlans(coachId: string): Promise<ClientPlanView[]> {
  const snap = await adminDb.collection("coaches").doc(coachId).collection("client_plans").get();
  const ms = (v: unknown) => millisOf(v) ?? 0;
  return snap.docs
    .map((d) => ({
      id: d.id,
      name: String(d.get("name") ?? ""),
      amountCents: Number(d.get("amountCents") ?? 0),
      interval: (d.get("interval") === "once" ? "once" : "month") as ClientPlanInterval,
      active: d.get("active") === true,
      created: ms(d.get("createdAt")),
    }))
    .sort((a, b) => Number(b.active) - Number(a.active) || b.created - a.created)
    .map((p) => ({ id: p.id, name: p.name, amountCents: p.amountCents, interval: p.interval, active: p.active }));
}

export type PaymentsView = {
  status: ReturnType<typeof connectStatusOf>;
  requirementsDue: string[];
  terms: string[];
  /** Repflow's fee on this coach's client payments now (their plan). */
  feePercent: number;
  feeText: string;
  plans: ClientPlanView[];
};

/** Billing → Get paid by clients. */
export async function getPaymentsView(coachId: string): Promise<PaymentsView> {
  const [config, snap, plans] = await Promise.all([
    getBillingConfig(),
    adminDb.collection("coaches").doc(coachId).get(),
    clientPlans(coachId),
  ]);
  const data = snap.data() ?? {};
  const connect = (data.connect ?? {}) as Record<string, unknown>;
  return {
    status: connectStatusOf(connect),
    requirementsDue: Array.isArray(connect.requirementsDue) ? connect.requirementsDue.map(String) : [],
    terms: paymentsTerms(config),
    feePercent: effectivePlan(data, config, Date.now()).feePercent,
    feeText: feeText(config),
    plans,
  };
}

export type ClientBillingView = {
  status: ClientBillingStatus;
  planName: string | null;
  price: string | null;
  monthly: boolean;
  currentPeriodEnd: number | null;
  lastPaidAt: number | null;
  lastFailedAt: number | null;
  hasLink: boolean;
  hasSubscription: boolean;
};

/** A client's Payments panel (their page). */
export async function getClientBillingView(
  coachId: string,
  clientId: string,
): Promise<{ billing: ClientBillingView; plans: ClientPlanView[]; ready: boolean }> {
  const coachRef = adminDb.collection("coaches").doc(coachId);
  const [coach, billingSnap, plans] = await Promise.all([
    coachRef.get(),
    coachRef.collection("clients").doc(clientId).collection("billing").doc("current").get(),
    clientPlans(coachId),
  ]);
  const b = billingSnap.data() ?? {};
  const status = (typeof b.status === "string" ? b.status : "none") as ClientBillingStatus;
  const interval = (b.interval === "once" ? "once" : "month") as ClientPlanInterval;
  return {
    billing: {
      status,
      planName: typeof b.planName === "string" ? b.planName : null,
      price: typeof b.amountCents === "number" ? clientPlanPrice(b.amountCents, interval) : null,
      monthly: interval === "month",
      currentPeriodEnd: millisOf(b.currentPeriodEnd),
      lastPaidAt: millisOf(b.lastPaidAt),
      lastFailedAt: millisOf(b.lastFailedAt),
      hasLink: typeof b.linkToken === "string" && status === "link_sent",
      hasSubscription: typeof b.subscriptionId === "string" && ["active", "past_due", "canceling"].includes(status),
    },
    plans: plans.filter((p) => p.active),
    ready: connectStatusOf((coach.data() ?? {}).connect).status === "ready",
  };
}
