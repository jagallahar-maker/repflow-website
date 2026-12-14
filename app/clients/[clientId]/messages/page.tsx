import { notFound } from "next/navigation";
import CoachMessagesPanel from "@/components/CoachMessagesPanel";
import CoachNotesSection from "@/components/CoachNotesSection";
import { CARD, SectionTitle } from "@/components/client/ui";
import { getCheckin, getMessages } from "@/lib/coach-client-data.ts";
import { getBestDisplayName, getClientSummary, getUserProfile } from "@/lib/coach-data";
import { getCoachNotes } from "@/lib/coach-notes-data";
import { getCoachSharing } from "@/lib/coach-sharing.ts";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";
import { formatDay } from "@/lib/trend.ts";

/**
 * Messages: the thread, then the coach's notes. A check-in's Reply lands
 * here with ?reply={checkinId}; that one check-in is read by id for the
 * "Replying to …" line, and only while check-ins are shared.
 */
export default async function ClientMessagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<{ reply?: string }>;
}) {
  const { clientId } = await params;
  const { reply } = await searchParams;
  const session = await requireCoach();
  if (!(await verifyClientBelongsToCoach(session.coachId, clientId))) notFound();

  const [summary, profile, messages, coachNotes, sharing] = await Promise.all([
    getClientSummary(clientId, session.coachId),
    getUserProfile(clientId),
    getMessages(session.coachId, clientId),
    getCoachNotes(session.coachId, clientId),
    reply ? getCoachSharing(clientId) : Promise.resolve(null),
  ]);
  if (!summary) notFound();

  const replyTo = reply && sharing?.checkins ? await getCheckin(clientId, reply) : null;
  const displayName = getBestDisplayName(summary, profile);

  return (
    <>
      <section id="messages" className={`mt-6 ${CARD}`}>
        <SectionTitle title="Messages" note="text only · kept for safety" />
        <CoachMessagesPanel
          clientId={clientId}
          clientName={displayName}
          messages={messages}
          unread={summary.unreadByCoach ?? 0}
          replyTo={replyTo ? { checkinId: replyTo.id, label: formatDay(replyTo.day) } : null}
        />
      </section>

      <div className="mt-6">
        <CoachNotesSection clientId={clientId} notes={coachNotes} />
      </div>
    </>
  );
}
