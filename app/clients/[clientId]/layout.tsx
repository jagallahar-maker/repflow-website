import Link from "next/link";
import { notFound } from "next/navigation";
import CoachHeader from "@/components/CoachHeader";
import EndCoachingButton from "@/components/EndCoachingButton";
import ClientTabs from "@/components/client/ClientTabs";
import { CARD } from "@/components/client/ui";
import { markCoachViewed } from "@/lib/coach-client-data.ts";
import { getAuthEmails, getBestDisplayName, getBestEmail, getClientSummary, getUserProfile } from "@/lib/coach-data";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";

/**
 * Everything that stays on screen whatever tab you're on.
 *
 * Deliberately cheap: name, email and the tab row only. The four summary
 * stats moved to Overview, because reading them needs weigh-ins and
 * sessions, and paying for those on the Messages tab is the thing this
 * whole restructure exists to stop.
 *
 * Each tab re-checks the coach owns this client. The Admin SDK bypasses
 * Firestore rules, so that check is the only thing standing between a
 * coach and someone else's athlete; it does not get to live only here.
 *
 * The coach's visit is logged here rather than on a tab. A layout is not
 * re-run when you move between its own child routes, so this fires once
 * per visit to a client and never on a tab click. On Overview it fired
 * again every time you came back to Overview, and not at all for anyone
 * who arrived on another tab first, which the /leads link now does.
 */
export default async function ClientLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const session = await requireCoach();
  if (!(await verifyClientBelongsToCoach(session.coachId, clientId))) notFound();

  const [summary, profile, authEmails] = await Promise.all([
    getClientSummary(clientId, session.coachId),
    getUserProfile(clientId),
    getAuthEmails([clientId]),
  ]);
  if (!summary) notFound();

  const displayName = getBestDisplayName(summary, profile);
  const email = getBestEmail(summary, authEmails.get(clientId));

  // Drives the athlete's "last viewed by your coach" line in the app and
  // the dashboard's new-shared-media flag.
  await markCoachViewed(session.coachId, clientId, profile?.timeZone);

  return (
    <main className="min-h-screen bg-black text-white px-4 py-6 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <CoachHeader
          coachId={session.coachId}
          coachDisplayName={session.coachDisplayName}
          showBilling={session.billingOpen}
        />

        <Link href="/clients" className="text-sm text-zinc-400 hover:text-white">
          &larr; Back to Clients
        </Link>

        <div className={`mt-4 ${CARD}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold truncate">{displayName}</h1>
              <p className="text-zinc-400 mt-1 text-sm truncate">{email}</p>
            </div>
            <EndCoachingButton clientId={clientId} clientName={displayName} />
          </div>

          <ClientTabs clientId={clientId} showBilling={session.billingOpen} />
        </div>

        {children}
      </div>
    </main>
  );
}
