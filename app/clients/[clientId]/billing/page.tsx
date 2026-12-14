import { notFound } from "next/navigation";
import ClientBillingPanel from "@/components/billing/ClientBillingPanel";
import { CARD, SectionTitle } from "@/components/client/ui";
import { getClientBillingView } from "@/lib/coach-billing-data";
import { getBestDisplayName, getClientSummary, getUserProfile } from "@/lib/coach-data";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";

/**
 * Billing: the client's plans by email link (coach payments step 4).
 * Only where Billing is open for this coach (the same gate as the tab and
 * the header's Billing link); anywhere else it doesn't exist.
 */
export default async function ClientBillingPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const session = await requireCoach();
  if (!(await verifyClientBelongsToCoach(session.coachId, clientId))) notFound();
  if (!session.billingOpen) notFound();

  const [summary, profile, clientBilling] = await Promise.all([
    getClientSummary(clientId, session.coachId),
    getUserProfile(clientId),
    getClientBillingView(session.coachId, clientId),
  ]);
  if (!summary) notFound();
  const displayName = getBestDisplayName(summary, profile);

  return (
    <section className={`mt-6 ${CARD}`}>
      <SectionTitle title="Payments" note="By email link, never in the app" />
      <ClientBillingPanel
        clientId={clientId}
        clientName={displayName}
        billing={clientBilling.billing}
        plans={clientBilling.plans}
        ready={clientBilling.ready}
      />
    </section>
  );
}
