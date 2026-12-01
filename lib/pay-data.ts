import { adminDb } from "@/lib/firebase-admin";
import { clientPlanPrice, connectStatusOf, type ClientPlanInterval } from "@/lib/coach-plan";

/**
 * The public pay pages (no sign-in; coach payments step 4), read with the
 * Admin SDK. Tokens are 32 random characters (192 bits); anything else is
 * "gone". Only the coach's display name, the plan's name and price are
 * shown: never the client's name or email. A link is gone once turned off,
 * replaced by a newer one, the plan is archived, the coach's Stripe
 * account isn't ready, or the client is no longer connected. The checks
 * here are for the page; startClientCheckout and openClientBillingPortal
 * check everything again.
 */

const TOKEN = /^[A-Za-z0-9_-]{32}$/;

export type PayLinkView =
  | { state: "gone" }
  | {
      state: "ok" | "paid";
      coachName: string;
      planName: string;
      price: string;
      monthly: boolean;
      manageToken: string | null;
    };

/** /pay/{token}. */
export async function getPayLink(token: string): Promise<PayLinkView> {
  if (!TOKEN.test(token)) return { state: "gone" };
  const link = (await adminDb.collection("payment_links").doc(token).get()).data();
  if (!link || link.revokedAt != null) return { state: "gone" };
  const coachRef = adminDb.collection("coaches").doc(String(link.coachId));
  const rosterRef = coachRef.collection("clients").doc(String(link.clientUid));
  const [coach, plan, roster, billing] = await Promise.all([
    coachRef.get(),
    coachRef.collection("client_plans").doc(String(link.planId)).get(),
    rosterRef.get(),
    rosterRef.collection("billing").doc("current").get(),
  ]);
  const p = plan.data();
  // Coaching ended (or the account was deleted): the link is gone, paid or not.
  if (!coach.exists || !p || roster.get("status") !== "active") return { state: "gone" };
  const paid = link.completedAt != null;
  if (!paid && (p.active !== true || connectStatusOf(coach.get("connect")).status !== "ready")) {
    return { state: "gone" };
  }
  const interval = (p.interval === "once" ? "once" : "month") as ClientPlanInterval;
  const manage = billing.get("manageToken");
  return {
    state: paid ? "paid" : "ok",
    coachName: String(coach.get("displayName") || "Your coach"),
    planName: String(p.name ?? ""),
    price: clientPlanPrice(Number(p.amountCents ?? 0), interval),
    monthly: interval === "month",
    manageToken: typeof manage === "string" ? manage : null,
  };
}

/** /pay/manage/{token}. */
export async function getManageLink(token: string): Promise<{ state: "gone" } | { state: "ok"; coachName: string }> {
  if (!TOKEN.test(token)) return { state: "gone" };
  const manage = (await adminDb.collection("payment_manage").doc(token).get()).data();
  if (!manage) return { state: "gone" };
  const coach = await adminDb.collection("coaches").doc(String(manage.coachId)).get();
  return { state: "ok", coachName: String(coach.get("displayName") || "your coach") };
}
