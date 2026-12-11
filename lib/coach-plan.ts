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
  /**
   * The coach's AI drafts a month (portal Build with AI and weekly
   * summaries together; subscriptions decision 15, 2026-12-11). Applies
   * only where limits apply ([coachAiDrafts]).
   */
  aiDraftsPerMonth: number;
};

/** The approved plans. Never name one "Pro" (that's the app's tier). */
export const DEFAULT_TIERS: Record<PlanTier, TierInfo> = {
  free: {name: "Free", clientLimit: 2, feePercent: 8, monthlyUsd: 0,
    yearlyUsd: 0, aiDraftsPerMonth: 20},
  starter: {name: "Starter", clientLimit: 10, feePercent: 3, monthlyUsd: 19,
    yearlyUsd: 190, aiDraftsPerMonth: 50},
  growth: {name: "Growth", clientLimit: 30, feePercent: 3, monthlyUsd: 49,
    yearlyUsd: 490, aiDraftsPerMonth: 100},
  studio: {name: "Studio", clientLimit: 75, feePercent: 3, monthlyUsd: 99,
    yearlyUsd: 990, aiDraftsPerMonth: 100},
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
  /** Days over the client limit before coaching tools pause. */
  overLimitGraceDays: number;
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
  overLimitGraceDays: 14,
  automaticTax: false,
  siteUrl: "https://www.repflow.fitness",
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
      aiDraftsPerMonth: Math.floor(num(o.aiDraftsPerMonth,
        def.aiDraftsPerMonth, 0, 10000)),
    };
  }
  return {
    openToAllCoaches: r.openToAllCoaches === true,
    previewCoachIds: ids,
    trialDays: Math.floor(num(r.trialDays, d.trialDays, 0, 90)),
    overLimitGraceDays: Math.floor(num(r.overLimitGraceDays,
      d.overLimitGraceDays, 0, 90)),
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
  /** AI drafts a month on this plan (TierInfo.aiDraftsPerMonth). */
  aiDraftsPerMonth: number;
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
    aiDraftsPerMonth: info.aiDraftsPerMonth,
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

// --- Client limits (step 2) --------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whether client limits are enforced for this coach: only where Billing
 * is open, so a coach who hits a limit can always upgrade. The one switch
 * (openToAllCoaches) turns on the tab and the limits together.
 * @param {string} coachId Coach id (handle).
 * @param {BillingConfig} config Config.
 * @return {boolean} Limits apply.
 */
export function limitsApply(coachId: string, config: BillingConfig):
  boolean {
  return billingOpenFor(coachId, config);
}

/**
 * A coach's AI drafts a month (aiBuildCoachDraft and aiCoachSummary
 * together): their plan's [TierInfo.aiDraftsPerMonth] (Free 20, Starter
 * 50, Growth and Studio 100) where limits apply. Elsewhere (before the
 * switch, when coaches can't buy a plan yet) the most any plan gives, so
 * nobody loses drafts they couldn't buy back.
 * @param {string} coachId Coach id (handle).
 * @param {CoachPlanFields} coach The coach doc's plan fields.
 * @param {BillingConfig} config Config.
 * @param {number} nowMs Now.
 * @return {number} Drafts a month.
 */
export function coachAiDrafts(coachId: string, coach: CoachPlanFields,
  config: BillingConfig, nowMs: number): number {
  if (!limitsApply(coachId, config)) {
    return Math.max(...PLAN_TIERS.map((t) => config.tiers[t].aiDraftsPerMonth));
  }
  return effectivePlan(coach, config, nowMs).aiDraftsPerMonth;
}

/**
 * Whether one more client may join (linkCoachByInviteCode, in the same
 * transaction that adds them). The refusal is shown as-is by every app
 * build (CoachService.linkErrorMessage passes failed-precondition
 * messages through unless they say "expired", "usage limit", "no longer
 * active" or "already linked", so it never does).
 * @param {object} input Coach, its active clients now, config, now.
 * @return {object} ok, or the message for the person joining.
 */
export function joinDecision(input: {
  coachId: string;
  coachName: string;
  coach: CoachPlanFields;
  activeClients: number;
  config: BillingConfig;
  nowMs: number;
}): {ok: true} | {ok: false; clientLimit: number; message: string} {
  const {coachId, coachName, coach, activeClients, config, nowMs} = input;
  if (!limitsApply(coachId, config)) return {ok: true};
  const plan = effectivePlan(coach, config, nowMs);
  if (activeClients < plan.clientLimit) return {ok: true};
  return {
    ok: false,
    clientLimit: plan.clientLimit,
    message: `${coachName.trim() || "This coach"} isn't taking new ` +
      "clients right now. Let them know you tried.",
  };
}

/** Where a coach stands against their plan's client limit. */
export type OverLimitState = {
  clientLimit: number;
  activeClients: number;
  /** activeClients >= clientLimit: nobody new can join. */
  full: boolean;
  over: boolean;
  overBy: number;
  /** When they went over (coaches/{c}.overLimitSince, else now). */
  since: number | null;
  graceEndsAt: number | null;
  /** Past the grace: coaching tools pause for the newest overBy clients. */
  paused: boolean;
};

/**
 * The coach's limit state (nothing applies where limits don't).
 * @param {string} coachId Coach id.
 * @param {object} coach coaches/{c} data (plan, planComp, overLimitSince).
 * @param {number} activeClients Active clients now.
 * @param {BillingConfig} config Config.
 * @param {number} nowMs Now.
 * @return {OverLimitState} State.
 */
export function overLimitState(coachId: string,
  coach: CoachPlanFields & {overLimitSince?: unknown},
  activeClients: number, config: BillingConfig, nowMs: number):
  OverLimitState {
  const limit = effectivePlan(coach, config, nowMs).clientLimit;
  if (!limitsApply(coachId, config)) {
    return {clientLimit: limit, activeClients, full: false, over: false,
      overBy: 0, since: null, graceEndsAt: null, paused: false};
  }
  const over = activeClients > limit;
  const since = over ? millisOf(coach.overLimitSince) ?? nowMs : null;
  const graceEndsAt = since == null ? null :
    since + config.overLimitGraceDays * DAY_MS;
  return {
    clientLimit: limit,
    activeClients,
    full: activeClients >= limit,
    over,
    overBy: over ? activeClients - limit : 0,
    since,
    graceEndsAt,
    paused: graceEndsAt != null && nowMs >= graceEndsAt,
  };
}

/**
 * The active clients who keep full coaching: everyone, unless the coach
 * is past the grace, then the clientLimit who joined first (linkedAt;
 * unknown dates last, then by id so the choice never flips).
 * @param {Array<object>} roster Active clients ({id, linkedAt}).
 * @param {OverLimitState} state Limit state.
 * @return {Set<string>} Covered client ids.
 */
export function coveredClientIds(
  roster: Array<{id: string; linkedAt: number | null}>,
  state: OverLimitState): Set<string> {
  if (!state.paused) return new Set(roster.map((r) => r.id));
  const sorted = [...roster].sort((a, b) =>
    (a.linkedAt ?? Infinity) - (b.linkedAt ?? Infinity) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return new Set(sorted.slice(0, state.clientLimit).map((r) => r.id));
}

/**
 * The over-limit email due now: day 0, 7 or 13 of the grace (only the
 * latest one reached; earlier ones missed aren't sent late), or null.
 * @param {number} sinceMs When they went over.
 * @param {number} nowMs Now.
 * @param {unknown} sent coaches/{c}.overLimitNotices ({d0, d7, d13}).
 * @return {string | null} "d0", "d7", "d13" or null.
 */
export function overLimitNoticeDue(sinceMs: number, nowMs: number,
  sent: unknown): "d0" | "d7" | "d13" | null {
  const s = (sent ?? {}) as Record<string, unknown>;
  const days = Math.floor((nowMs - sinceMs) / DAY_MS);
  for (const [key, day] of [["d13", 13], ["d7", 7], ["d0", 0]] as const) {
    if (days >= day) return s[key] != null ? null : key;
  }
  return null;
}

// --- Client payments (steps 3 and 4) -----------------------------------------

/**
 * The payments agreement a coach accepts before setting up client
 * payments (Billing → Get paid by clients). Saved on coaches/{c}.connect
 * as termsVersion + termsAcceptedAt; bump the version to ask again.
 */
export const PAYMENTS_TERMS_VERSION = 1;

/** Stripe's agreement for connected accounts (linked from the terms). */
export const STRIPE_CONNECTED_ACCOUNT_AGREEMENT_URL =
  "https://stripe.com/legal/connect-account";

/**
 * Repflow's fee in words, from the plan table (never typed twice):
 * "3% on a paid Repflow plan, 8% on Free".
 * @param {BillingConfig} config Config.
 * @return {string} Text.
 */
export function feeText(config: BillingConfig): string {
  const paid = PAID_TIERS.map((t) => config.tiers[t].feePercent);
  const free = `${config.tiers.free.feePercent}% on Free`;
  if (paid.every((p) => p === paid[0])) {
    return `${paid[0]}% on a paid Repflow plan, ${free}`;
  }
  return PAID_TIERS.map((t) => `${config.tiers[t].feePercent}% on ` +
    config.tiers[t].name).join(", ") + `, ${free}`;
}

/**
 * The points the coach agrees to (shown as written; the fee comes from
 * the plan table).
 * @param {BillingConfig} config Config.
 * @return {string[]} Points.
 */
export function paymentsTerms(config: BillingConfig): string[] {
  return [
    "You're the seller. Clients pay you directly, through your own " +
      "Stripe account and under your business name.",
    "Refunds, disputes and chargebacks are yours to handle, in your " +
      "Stripe Dashboard. Sales tax on your coaching is yours too.",
    "Repflow's fee comes out of each successful client payment, on top of " +
      `Stripe's own fees: ${feeText(config)}. There's no fee on a failed ` +
      "payment.",
    "Payment links and prices go to clients by email only, never in the " +
      "Repflow app.",
    "Your Stripe account is covered by Stripe's Connected Account " +
      "Agreement.",
  ];
}

export type ConnectStatus = "not_started" | "pending" | "ready" | "needs_info";

/**
 * The coach's Stripe account status for the Billing tab, from
 * coaches/{c}.connect (saved by the functions from Stripe):
 *   not_started: no account yet (or Stripe disconnected it);
 *   needs_info: Stripe needs something from the coach;
 *   pending: Stripe is reviewing;
 *   ready: clients can pay.
 * @param {unknown} connect coaches/{c}.connect.
 * @return {object} Status, whether the terms are agreed, and a message.
 */
export function connectStatusOf(connect: unknown): {
  status: ConnectStatus; termsAccepted: boolean; payoutsReady: boolean;
  message: string;
} {
  const c = (connect ?? {}) as Record<string, unknown>;
  const termsAccepted = typeof c.termsVersion === "number" &&
    c.termsVersion >= PAYMENTS_TERMS_VERSION;
  const payoutsReady = c.payouts === "active";
  if (typeof c.accountId !== "string" || !c.accountId) {
    return {status: "not_started", termsAccepted, payoutsReady,
      message: "Set up payments to get paid by clients."};
  }
  if (c.disconnectedAt != null) {
    return {status: "not_started", termsAccepted, payoutsReady,
      message: "Your Stripe account was disconnected from Repflow. Set up " +
        "payments again to get paid by clients."};
  }
  const due = Array.isArray(c.requirementsDue) ? c.requirementsDue : [];
  if (c.cardPayments === "rejected") {
    return {status: "needs_info", termsAccepted, payoutsReady,
      message: "Stripe couldn't approve this account. Check your Stripe " +
        "Dashboard."};
  }
  if (due.length > 0 || c.cardPayments === "restricted") {
    return {status: "needs_info", termsAccepted, payoutsReady,
      message: "Stripe needs more information before clients can pay you."};
  }
  if (c.cardPayments === "active") {
    return {status: "ready", termsAccepted, payoutsReady,
      message: payoutsReady ? "Clients can pay you." :
        "Clients can pay you. Payouts to your bank are still being set up."};
  }
  return {status: "pending", termsAccepted, payoutsReady,
    message: "Stripe is reviewing your details. This usually takes a few " +
      "minutes."};
}

export type ClientPlanInterval = "month" | "once";

/** Limits on client plans (USD only). */
export const CLIENT_PLAN_LIMITS = {
  nameMax: 60,
  minCents: 100,
  maxCents: 1_000_000,
  maxActive: 20,
};

/**
 * A client plan from the Billing tab form: a name, a whole number of
 * cents (USD), monthly or one-time.
 * @param {unknown} raw {name, amountCents, interval}.
 * @return {object} The plan, or a coach-facing message.
 */
export function parseClientPlan(raw: unknown):
  {ok: true; plan: {name: string; amountCents: number;
    interval: ClientPlanInterval}} | {ok: false; message: string} {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = typeof r.name === "string" ?
    r.name.replace(/\s+/g, " ").trim() : "";
  const L = CLIENT_PLAN_LIMITS;
  if (!name) return {ok: false, message: "Give the plan a name."};
  if (name.length > L.nameMax) {
    return {ok: false, message: `Plan names can be up to ${L.nameMax} ` +
      "characters."};
  }
  if (name.split("").some((ch) => ch.charCodeAt(0) < 32)) {
    return {ok: false, message: "Give the plan a name."};
  }
  const cents = r.amountCents;
  if (typeof cents !== "number" || !Number.isInteger(cents) ||
    cents < L.minCents || cents > L.maxCents) {
    return {ok: false, message: `Prices go from ${usdText(L.minCents)} to ` +
      `${usdText(L.maxCents)}.`};
  }
  if (r.interval !== "month" && r.interval !== "once") {
    return {ok: false, message: "Pick monthly or one-time."};
  }
  return {ok: true, plan: {name, amountCents: cents,
    interval: r.interval}};
}

/**
 * "$150" or "$12.50".
 * @param {number} cents Amount in cents.
 * @return {string} Text.
 */
export function usdText(cents: number): string {
  const d = cents / 100;
  return "$" + (Number.isInteger(d) ?
    d.toLocaleString("en-US") :
    d.toLocaleString("en-US", {minimumFractionDigits: 2,
      maximumFractionDigits: 2}));
}

/**
 * "$150/month" or "$399 one-time".
 * @param {number} amountCents Price.
 * @param {ClientPlanInterval} interval Monthly or one-time.
 * @return {string} Text.
 */
export function clientPlanPrice(amountCents: number,
  interval: ClientPlanInterval): string {
  return usdText(amountCents) + (interval === "month" ? "/month" :
    " one-time");
}

/**
 * Repflow's fee on one payment (cents, rounded to the nearest cent).
 * @param {number} amountCents Payment.
 * @param {number} feePercent effectivePlan(...).feePercent.
 * @return {number} Fee in cents.
 */
export function applicationFeeCents(amountCents: number,
  feePercent: number): number {
  return Math.round(amountCents * feePercent / 100);
}

/** A client's payment status (roster billingStatus). */
export type ClientBillingStatus = "none" | "link_sent" | "active" |
  "canceling" | "past_due" | "canceled" | "paid";

/**
 * What the portal shows for a client's billing status.
 * @param {unknown} status coaches/{c}/clients/{uid}.billingStatus.
 * @return {object} Label and tone.
 */
export function billingStatusLabel(status: unknown):
  {label: string; tone: "good" | "warn" | "bad" | "plain"} | null {
  switch (status) {
  case "link_sent": return {label: "Link sent", tone: "plain"};
  case "active": return {label: "Paying", tone: "good"};
  case "canceling": return {label: "Ends after this period", tone: "warn"};
  case "past_due": return {label: "Payment failed", tone: "bad"};
  case "canceled": return {label: "Payments stopped", tone: "plain"};
  case "paid": return {label: "Paid", tone: "good"};
  default: return null;
  }
}
