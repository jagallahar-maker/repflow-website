import Link from "next/link";
import type { OverLimitState } from "@/lib/coach-plan";

/**
 * Where the coach stands against their plan's client limit (coach
 * payments step 2), on Clients and Billing. Says nothing when there's
 * room (or limits don't apply yet: Billing not open). The rules are
 * lib/coach-plan.ts overLimitState; the functions enforce them.
 */
export default function PlanLimitBanner({
  limit,
  planName,
  showLink = true,
}: {
  limit: OverLimitState;
  planName: string;
  showLink?: boolean;
}) {
  const day = (ms: number | null) =>
    ms == null
      ? ""
      : new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });
  const n = limit.overBy;
  const clients = `${n} ${n === 1 ? "client" : "clients"}`;

  let text: string | null = null;
  let tone: "warn" | "bad" = "warn";
  if (limit.paused) {
    tone = "bad";
    text =
      `Coaching tools are paused for ${clients}: the ${n === 1 ? "one" : n} who joined most recently. ` +
      `You have ${limit.activeClients} active clients and ${planName} allows ${limit.clientLimit}, so you ` +
      "can't assign or update their programs or draft with AI. Messages still work. Upgrade or end clients to turn it back on.";
  } else if (limit.over) {
    tone = "bad";
    text =
      `You have ${limit.activeClients} active clients and ${planName} allows ${limit.clientLimit}. ` +
      `Upgrade or end ${clients} by ${day(limit.graceEndsAt)}. After that, coaching tools pause for the ${clients} ` +
      "who joined most recently. Nobody is disconnected.";
  } else if (limit.full) {
    text =
      `You're at ${limit.activeClients} of ${limit.clientLimit} active clients on ${planName}. ` +
      "New clients can't join until you upgrade or end a client.";
  } else if (limit.clientLimit > 2 && limit.activeClients >= Math.ceil(limit.clientLimit * 0.8)) {
    text = `You're using ${limit.activeClients} of ${limit.clientLimit} active clients on ${planName}.`;
  }
  if (!text) return null;

  return (
    <div
      role="status"
      className={`rounded-2xl border p-4 text-sm ${
        tone === "bad" ? "border-red-500/40 bg-red-500/10 text-red-200" : "border-amber-500/40 bg-amber-500/10 text-amber-200"
      }`}
      suppressHydrationWarning
    >
      {text}
      {showLink && (
        <>
          {" "}
          <Link href="/billing" className="underline underline-offset-2 hover:text-white">
            Billing
          </Link>
        </>
      )}
    </div>
  );
}
