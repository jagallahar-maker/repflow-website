import type { Metadata } from "next";
import PayAction from "@/components/pay/PayActions";
import { getManageLink } from "@/lib/pay-data";

/**
 * /pay/manage/{token}: the "Manage payments" link in every payment email
 * to a client (coach payments step 4). No sign-in. The button opens
 * Stripe's billing page on the coach's Stripe account (card, receipts,
 * cancel at the end of the period): openClientBillingPortal.
 */

export const metadata: Metadata = {
  title: "Manage payments",
  robots: { index: false, follow: false },
};

export default async function ManagePaymentsPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await getManageLink(token);

  return (
    <main className="min-h-screen bg-black text-white px-4 py-10">
      <div className="max-w-md mx-auto">
        {link.state === "gone" ? (
          <>
            <h1 className="text-2xl font-bold">This link doesn&apos;t work anymore</h1>
            <p className="mt-3 text-zinc-400">Ask your coach for help with your payments.</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">Your payments to {link.coachName}</h1>
            <p className="mt-3 text-zinc-400">
              Update your card, see receipts, or stop monthly payments, on Stripe.
            </p>
            <div className="mt-8">
              <PayAction kind="manage" token={token} label="Open billing" />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
