"use client";

import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase-client";

/** Coach plans (functions/src/billing/coachBilling.ts). */

const call = <T>(name: string) => {
  const fn = httpsCallable<Record<string, unknown>, T>(functions, name, { timeout: 30000 });
  return async (data: Record<string, unknown> = {}) => (await fn(data)).data;
};

export const getCoachBillingSetup = call<{
  stripeMode: "test" | "live" | "unknown";
  missing: string[];
  mismatched: string[];
}>("getCoachBillingSetup");
export const startCoachPlan = call<{ url: string }>("startCoachPlan");
export const changeCoachPlan = call<{ changed: boolean }>("changeCoachPlan");
export const openCoachBillingPortal = call<{ url: string }>("openCoachBillingPortal");

/** Client payments (functions/src/billing/clientPayments.ts). */
export const startPaymentsSetup = call<{ url: string }>("startPaymentsSetup");
export const refreshPaymentsStatus = call<{ status: string; message: string }>("refreshPaymentsStatus");
export const saveClientPlan = call<{ planId: string }>("saveClientPlan");
export const archiveClientPlan = call<{ archived: boolean }>("archiveClientPlan");
export const sendPaymentLink = call<{ url: string; emailed: boolean }>("sendPaymentLink");
export const revokePaymentLink = call<{ revoked: boolean }>("revokePaymentLink");
export const cancelClientBilling = call<{ stopped: boolean }>("cancelClientBilling");
/** Public pay pages (no sign-in). */
export const startClientCheckout = call<{ url: string }>("startClientCheckout");
export const openClientBillingPortal = call<{ url: string }>("openClientBillingPortal");
