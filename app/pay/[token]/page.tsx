import type { Metadata } from "next";
import Link from "next/link";
import PayAction from "@/components/pay/PayActions";
import { getPayLink } from "@/lib/pay-data";

/**
 * /pay/{token}: a coach's payment link, opened from the email the coach
 * sent (coach payments step 4). No sign-in. Shows the coach's name and
 * the plan's name and price; the button opens Stripe Checkout on the
 * coach's Stripe account (startClientCheckout). Stripe sends the client
 * back here with ?paid=1.
 */

export const metadata: Metadata = {
  title: "Payment",
  robots: { index: false, follow: false },
};

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await params;
  const paidNow = (await searchParams).paid === "1";
  const link = await getPayLink(token);

  return (
    <main className="min-h-screen bg-black text-white px-4 py-10">
      <div className="max-w-md mx-auto">
        {link.state === "gone" ? (
          <>
            <h1 className="text-2xl font-bold">This link doesn&apos;t work anymore</h1>
            <p className="mt-3 text-zinc-400">Ask your coach for a new one.</p>
          </>
        ) : paidNow || link.state === "paid" ? (
          <>
            <h1 className="text-2xl font-bold">Paid. Thanks!</h1>
            <p className="mt-3 text-zinc-400">
              {link.coachName} has been told. Stripe emails your receipt.
            </p>
            {link.manageToken && (
              <p className="mt-6 text-sm">
                <Link href={`/pay/manage/${link.manageToken}`} className="underline underline-offset-2">
                  Manage payments
                </Link>
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-zinc-400">{link.coachName}</p>
            <h1 className="mt-1 text-2xl font-bold">{link.planName}</h1>
            <p className="mt-2 text-xl">{link.price}</p>
            {link.monthly && (
              <p className="mt-1 text-sm text-zinc-400">Renews each month until you or your coach stops it.</p>
            )}
            <div className="mt-8">
              <PayAction kind="checkout" token={token} label="Continue to secure checkout" />
            </div>
            <p className="mt-6 text-xs text-zinc-500">
              You pay {link.coachName}&apos;s business through Stripe. Repflow never sees your card. Questions about the
              price or a refund? Ask {link.coachName}.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
