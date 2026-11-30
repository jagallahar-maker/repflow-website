import { adminDb } from "@/lib/firebase-admin";
import {
  billingOpenFor,
  effectivePlan,
  mergeBillingConfig,
  OPEN_STATUSES,
  overLimitState,
  type BillingConfig,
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
