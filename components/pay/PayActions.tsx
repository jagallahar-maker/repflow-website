"use client";

import { useState } from "react";
import { openClientBillingPortal, startClientCheckout } from "@/lib/coach-billing-client";

function errorText(err: unknown, fallback: string): string {
  return (err as { message?: string })?.message || fallback;
}

/**
 * The pay pages' one button (no sign-in): Stripe Checkout for a payment
 * link, or Stripe's billing page for a manage link. Both are made by the
 * functions on the coach's Stripe account.
 */
export default function PayAction({
  kind,
  token,
  label,
}: {
  kind: "checkout" | "manage";
  token: string;
  label: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const { url } =
        kind === "checkout"
          ? await startClientCheckout({ token })
          : await openClientBillingPortal({ manageToken: token });
      window.location.assign(url);
    } catch (err) {
      setError(errorText(err, "Something went wrong. Try again in a minute."));
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        onClick={go}
        disabled={busy}
        className="w-full sm:w-auto bg-[#9EFD06] text-black font-semibold px-6 py-3 rounded-full disabled:opacity-60"
      >
        {busy ? "Opening Stripe…" : label}
      </button>
      {error && (
        <p role="status" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
