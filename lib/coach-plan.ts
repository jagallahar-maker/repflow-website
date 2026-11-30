/**
 * Coach plans: tiers, the billing config, the plan a coach is on, and the
 * rules for starting and changing a plan (pure).
 * Design: app/docs/coach-payments-proposal.md (approved 2026-11-24).
 *
 * ONE COPY OF THE RULES, TWO IDENTICAL FILES: functions/src/billing/
 * coachPlan.ts (the server, the source of truth) and
 * website/lib/coach-plan.ts (the portal's Billing tab). Copy after
 * editing; functions/test/coach-plan.test.js fails when they differ.
 * Self-contained on purpose (no imports).
 */

export type PlanTier = "free" | "starter" | "growth" | "studio";
export type PaidTier = "starter" | "growth" | "studio";
export type PlanInterval = "month" | "year";

export const PAID_TIERS: PaidTier[] = ["starter", "growth", "studio"];
export const PLAN_TIERS: PlanTier[] = ["free", "starter", "growth", "studio"];
export const PLAN_INTERVALS: PlanInterval[] = ["month", "year"];

/** One plan: what the Billing tab shows and what the limits use. */
export type TierInfo = {
  name: string;
  /** Active clients (roster status "active"); leads never count. */
  clientLimit: number;
  /** Repflow's fee on client payments (step 4), on top of Stripe's. */
  feePercent: number;
  /** Shown on the Billing tab. Stripe charges its own price (lookup key). */
  monthlyUsd: number;
  yearlyUsd: number;
};

/** The approved plans. Never name one "Pro" (that's the app's tier). */
export const DEFAULT_TIERS: Record<PlanTier, TierInfo> = {
  free: {name: "Free", clientLimit: 2, feePercent: 8, monthlyUsd: 0,
    yearlyUsd: 0},
  starter: {name: "Starter", clientLimit: 10, feePercent: 3, monthlyUsd: 19,
    yearlyUsd: 190},
  growth: {name: "Growth", clientLimit: 30, feePercent: 3, monthlyUsd: 49,
    yearlyUsd: 490},
  studio: {name: "Studio", clientLimit: 75, feePercent: 3, monthlyUsd: 99,
    yearlyUsd: 990},
};

/** config/billing merged over these defaults (mergeBillingConfig). */
export type BillingConfig = {
  /**
   * THE ONE SWITCH: true shows the Billing tab to every coach and lets
   * every coach use the plan functions. Until then, only previewCoachIds.
   */
  openToAllCoaches: boolean;
  /** Coach ids (handles) who see Billing before the switch. */
  previewCoachIds: string[];
  /** Free trial on a coach's first paid plan; 0 = no trial. */
  trialDays: number;
  /** Stripe Tax on coach plans (off until an accountant says). */
  automaticTax: boolean;
  /** Where Stripe sends coaches back to. */
  siteUrl: string;
  tiers: Record<PlanTier, TierInfo>;
};

export const DEFAULT_BILLING_CONFIG: BillingConfig = {
  openToAllCoaches: false,
  previewCoachIds: ["justin"],
  trialDays: 30,
  automaticTax: false,
  siteUrl: "https://repflowcoach.com",
  tiers: DEFAULT_TIERS,
};

/**
 * [raw] (Firestore config/billing) merged over the defaults; anything
 * missing or out of range keeps the default.
 * @param {unknown} raw config/billing data.
 * @return {BillingConfig} Config.
 */
export function mergeBillingConfig(raw: unknown): BillingConfig {
  const d = DEFAULT_BILLING_CONFIG;
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, def: number, lo: number, hi: number) =>
    typeof v === "number" && isFinite(v) && v >= lo && v <= hi ? v : def;
  const ids = Array.isArray(r.previewCoachIds) ?
    r.previewCoachIds.filter((x) => typeof x === "string")
      .map((x) => (x as string).trim().toLowerCase()).filter(Boolean) :
    d.previewCoachIds;
  const site = typeof r.siteUrl === "string" &&
    /^https:\/\/[^\s/]+$/.test(r.siteUrl) ? r.siteUrl : d.siteUrl;
  const rt = (r.tiers ?? {}) as Record<string, Record<string, unknown>>;
  const tiers = {} as Record<PlanTier, TierInfo>;
  for (const t of PLAN_TIERS) {
    const o = rt[t] ?? {};
    const def = d.tiers[t];
    tiers[t] = {
      name: def.name,
      clientLimit: Math.floor(num(o.clientLimit, def.clientLimit, 0, 10000)),
      feePercent: num(o.feePercent, def.feePercent, 0, 20),
      monthlyUsd: num(o.monthlyUsd, def.monthlyUsd, 0, 100000),
      yearlyUsd: num(o.yearlyUsd, def.yearlyUsd, 0, 1000000),
    };
  }
  return {
    openToAllCoaches: r.openToAllCoaches === true,
    previewCoachIds: ids,
    trialDays: Math.floor(num(r.trialDays, d.trialDays, 0, 90)),
    automaticTax: r.automaticTax === true,
    siteUrl: site,
    tiers,
  };
}

/**
 * Whether this coach sees the Billing tab and may use the plan functions.
 * @param {string} coachId Coach id (handle).
 * @param {BillingConfig} config Config.
 * @return {boolean} Open.
 */
export function billingOpenFor(coachId: string, config: BillingConfig):
  boolean {
  return config.openToAllCoaches ||
    config.previewCoachIds.includes(coachId.toLowerCase());
}

/**
 * The Stripe price lookup key for a plan ("starter_monthly").
 * @param {PaidTier} tier Plan.
 * @param {PlanInterval} interval Billing period.
 * @return {string} Lookup key.
 */
export function lookupKeyFor(tier: PaidTier, interval: PlanInterval):
  string {
  return `${tier}_${interval === "year" ? "yearly" : "monthly"}`;
}

/** The six lookup keys step 0.4 created in Stripe. */
export const ALL_LOOKUP_KEYS: string[] = (() => {
  const out: string[] = [];
  for (const t of PAID_TIERS) {
    for (const i of PLAN_INTERVALS) out.push(lookupKeyFor(t, i));
  }
  return out;
})();

/**
 * The plan a lookup key stands for, or null for any other price.
 * @param {unknown} key Stripe price lookup_key.
 * @return {{tier: PaidTier, interval: PlanInterval} | null} Plan.
 */
export function planFromLookupKey(key: unknown):
  {tier: PaidTier; interval: PlanInterval} | null {
  if (typeof key !== "string") return null;
  const m = /^(starter|growth|studio)_(monthly|yearly)$/.exec(key);
  if (!m) return null;
  return {tier: m[1] as PaidTier, interval: m[2] === "yearly" ?
    "year" : "month"};
}

/** Stripe subscription statuses that keep a paid plan's limits. */
export const LIVE_STATUSES = ["trialing", "active", "past_due"];

/**
 * Statuses where the coach still has a subscription to fix or change
 * (never start a second one).
 */
export const OPEN_STATUSES = [...LIVE_STATUSES, "unpaid", "paused",
  "incomplete"];

/**
 * Milliseconds from a Firestore Timestamp, Date, ISO string or number.
 * @param {unknown} v Value.
 * @return {number | null} Milliseconds, or null.
 */
export function millisOf(v: unknown): number | null {
  if (v == null) return null;
  if (typeof v === "number") return isFinite(v) ? v : null;
  if (typeof v === "string") {
    const t = Date.parse(v);
    return isNaN(t) ? null : t;
  }
  if (v instanceof Date) return v.getTime();
  const o = v as {toMillis?: () => number; _seconds?: number};
  if (typeof o.toMillis === "function") return o.toMillis();
  if (typeof o._seconds === "number") return o._seconds * 1000;
  return null;
}

/** The billing fields on coaches/{coachId} (written only by functions). */
export type CoachPlanFields = {
  plan?: unknown;
  planComp?: unknown;
  trialUsedAt?: unknown;
};

/** coaches/{c}.plan as the Billing tab needs it. */
export type StoredPlan = {
  tier: PaidTier | null;
  interval: PlanInterval | null;
  status: string;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: number | null;
  trialEnd: number | null;
  cancelAtPeriodEnd: boolean;
};

/**
 * coaches/{c}.plan, or null when the coach never had a subscription.
 * @param {unknown} raw The plan field.
 * @return {StoredPlan | null} Plan.
 */
export function storedPlanOf(raw: unknown): StoredPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const tier = PAID_TIERS.includes(p.tier as PaidTier) ?
    p.tier as PaidTier : null;
  const interval = PLAN_INTERVALS.includes(p.interval as PlanInterval) ?
    p.interval as PlanInterval : null;
  return {
    tier,
    interval,
    status: typeof p.status === "string" ? p.status : "",
    stripeSubscriptionId: typeof p.stripeSubscriptionId === "string" ?
      p.stripeSubscriptionId : null,
    currentPeriodEnd: millisOf(p.currentPeriodEnd),
    trialEnd: millisOf(p.trialEnd),
    cancelAtPeriodEnd: p.cancelAtPeriodEnd === true,
  };
}

/** The plan a coach is on right now. */
export type EffectivePlan = {
  tier: PlanTier;
  name: string;
  clientLimit: number;
  feePercent: number;
  /** comp = granted by Justin (planComp); stripe = a paid subscription. */
  source: "comp" | "stripe" | "free";
  /** Clients of this coach get Pro (entitlements.pro, step 5). */
  clientsGetPro: boolean;
  /** The Stripe subscription, live or not (null: never had one). */
  stripe: StoredPlan | null;
  /** An active comp plan. until null = no end date. */
  comp: {tier: PaidTier; until: number | null} | null;
};

/**
 * The plan in force: an active comp plan or a live Stripe subscription,
 * whichever allows more clients, else Free.
 * @param {CoachPlanFields} coach coaches/{c} data.
 * @param {BillingConfig} config Config.
 * @param {number} nowMs Now.
 * @return {EffectivePlan} Plan.
 */
export function effectivePlan(coach: CoachPlanFields, config: BillingConfig,
  nowMs: number): EffectivePlan {
  const stripe = storedPlanOf(coach.plan);
  const c = (coach.planComp ?? null) as Record<string, unknown> | null;
  const compTier = c && PAID_TIERS.includes(c.tier as PaidTier) ?
    c.tier as PaidTier : null;
  const compUntil = c ? millisOf(c.until) : null;
  const comp = compTier && (compUntil == null || compUntil > nowMs) ?
    {tier: compTier, until: compUntil} : null;
  const stripeTier = stripe && stripe.tier &&
    LIVE_STATUSES.includes(stripe.status) ? stripe.tier : null;

  let tier: PlanTier = "free";
  let source: EffectivePlan["source"] = "free";
  const limit = (t: PlanTier) => config.tiers[t].clientLimit;
  if (stripeTier) {
    tier = stripeTier;
    source = "stripe";
  }
  if (comp && limit(comp.tier) > limit(tier)) {
    tier = comp.tier;
    source = "comp";
  }
  const info = config.tiers[tier];
  return {
    tier,
    name: info.name,
    clientLimit: info.clientLimit,
    feePercent: info.feePercent,
    source,
    clientsGetPro: tier !== "free",
    stripe,
    comp,
  };
}

/**
 * The smallest plan that fits [activeClients], or null over every limit.
 * @param {number} activeClients Active clients.
 * @param {BillingConfig} config Config.
 * @return {PlanTier | null} Plan.
 */
export function smallestTierFor(activeClients: number,
  config: BillingConfig): PlanTier | null {
  for (const t of PLAN_TIERS) {
    if (activeClients <= config.tiers[t].clientLimit) return t;
  }
  return null;
}

/** Why a plan can't be started or changed; message is coach-facing. */
export type PlanRefusal = {
  ok: false;
  reason: "closed" | "notApproved" | "badPlan" | "hasPlan" | "noPlan" |
    "pastDue" | "overLimit";
  message: string;
};

/**
 * Whether a coach may start a paid plan through Stripe Checkout, and with
 * a trial (once per coach).
 * @param {object} input The coach and the plan asked for.
 * @return {object} The decision.
 */
export function decideStart(input: {
  coachId: string;
  isActive: boolean;
  coach: CoachPlanFields;
  tier: unknown;
  interval: unknown;
  config: BillingConfig;
}): {ok: true; tier: PaidTier; interval: PlanInterval; lookupKey: string;
  trialDays: number} | PlanRefusal {
  const {coachId, isActive, coach, tier, interval, config} = input;
  if (!billingOpenFor(coachId, config)) {
    return {ok: false, reason: "closed",
      message: "Plans aren't available on your account yet."};
  }
  if (!isActive) {
    return {ok: false, reason: "notApproved",
      message: "Your coach account isn't approved yet."};
  }
  if (!PAID_TIERS.includes(tier as PaidTier) ||
    !PLAN_INTERVALS.includes(interval as PlanInterval)) {
    return {ok: false, reason: "badPlan", message: "Pick a plan."};
  }
  const current = storedPlanOf(coach.plan);
  if (current && OPEN_STATUSES.includes(current.status)) {
    return {ok: false, reason: "hasPlan",
      message: "You already have a plan. Use Change plan or Manage " +
        "billing."};
  }
  const t = tier as PaidTier;
  const i = interval as PlanInterval;
  return {
    ok: true,
    tier: t,
    interval: i,
    lookupKey: lookupKeyFor(t, i),
    trialDays: coach.trialUsedAt == null ? config.trialDays : 0,
  };
}

/**
 * Whether a coach may switch their Stripe plan to [tier] / [interval]:
 * only with a trialing or active subscription, and only to a plan that
 * still fits their active clients (a comp plan counts).
 * @param {object} input The coach, the plan asked for, active clients.
 * @return {object} The decision.
 */
export function decideChange(input: {
  coachId: string;
  coach: CoachPlanFields;
  tier: unknown;
  interval: unknown;
  activeClients: number;
  config: BillingConfig;
  nowMs: number;
}): {ok: true; same: boolean; tier: PaidTier; interval: PlanInterval;
  lookupKey: string} | PlanRefusal {
  const {coachId, coach, tier, interval, activeClients, config, nowMs} =
    input;
  if (!billingOpenFor(coachId, config)) {
    return {ok: false, reason: "closed",
      message: "Plans aren't available on your account yet."};
  }
  if (!PAID_TIERS.includes(tier as PaidTier) ||
    !PLAN_INTERVALS.includes(interval as PlanInterval)) {
    return {ok: false, reason: "badPlan", message: "Pick a plan."};
  }
  const current = storedPlanOf(coach.plan);
  if (!current || !current.stripeSubscriptionId ||
    !LIVE_STATUSES.includes(current.status)) {
    return {ok: false, reason: "noPlan",
      message: "You don't have a paid plan to change. Start one instead."};
  }
  if (current.status === "past_due") {
    return {ok: false, reason: "pastDue",
      message: "Your last payment didn't go through. Update your card " +
        "in Manage billing first."};
  }
  const t = tier as PaidTier;
  const i = interval as PlanInterval;
  const same = current.tier === t && current.interval === i;
  if (!same) {
    const after = effectivePlan(
      {...coach, plan: {...(coach.plan as object), tier: t, interval: i}},
      config, nowMs);
    if (activeClients > after.clientLimit) {
      const over = activeClients - after.clientLimit;
      const fits = smallestTierFor(activeClients, config);
      return {ok: false, reason: "overLimit",
        message: `You have ${activeClients} active clients. ` +
          `${config.tiers[t].name} allows ${after.clientLimit}. End ` +
          `${over} ${over === 1 ? "client" : "clients"}` +
          (fits && fits !== "free" ?
            ` or choose ${config.tiers[fits].name}.` : ".")};
    }
  }
  return {ok: true, same, tier: t, interval: i,
    lookupKey: lookupKeyFor(t, i)};
}
