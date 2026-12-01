import { notFound } from "next/navigation";
import CoachHeader from "@/components/CoachHeader";
import BillingPanel from "@/components/billing/BillingPanel";
import ClientPaymentsPanel from "@/components/billing/ClientPaymentsPanel";
import { getBillingView, getPaymentsView } from "@/lib/coach-billing-data";
import { requireCoach } from "@/lib/coach-session";

/**
 * /billing: the coach's Repflow plan (step 1 of
 * app/docs/coach-payments-proposal.md). Shown only to coaches the
 * config/billing gate lets in (session.billingOpen); anyone else gets a
 * 404, and the functions refuse them too. Stripe sends coaches back here
 * with ?checkout=success or ?checkout=canceled.
 */
export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await requireCoach();
  if (!session.billingOpen) notFound();
  const { checkout, connect } = await searchParams;
  const [view, payments] = await Promise.all([
    getBillingView(session.coachId),
    getPaymentsView(session.coachId),
  ]);

  return (
    <main className="min-h-screen bg-black text-white px-4 py-6 sm:p-6">
      <div className="max-w-4xl mx-auto">
        <CoachHeader
          coachId={session.coachId}
          coachDisplayName={session.coachDisplayName}
          showBilling={session.billingOpen}
        />
        <h1 className="text-2xl sm:text-3xl font-bold">Billing</h1>
        <p className="text-zinc-400 mt-1 mb-6">Your Repflow coach plan.</p>
        <BillingPanel
          view={view}
          checkout={checkout === "success" || checkout === "canceled" ? checkout : null}
        />
        <div className="mt-6">
          <ClientPaymentsPanel
            view={payments}
            connectParam={connect === "return" || connect === "refresh" ? connect : null}
          />
        </div>
      </div>
    </main>
  );
}
