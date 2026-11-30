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
