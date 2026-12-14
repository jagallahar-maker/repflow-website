import { notFound } from "next/navigation";
import WeeklySummaryPanel from "@/components/WeeklySummaryPanel";
import { CARD, SectionTitle } from "@/components/client/ui";
import LeadAnswers from "@/components/intake/LeadAnswers";
import ProgrammingPanel from "@/components/library/ProgrammingPanel";
import { getWeighIns } from "@/lib/coach-client-data.ts";
import {
  formatShortDate,
  formatWeight,
  getAuthEmails,
  getBestDisplayName,
  getBestEmail,
  getClientSummary,
  getUserProfile,
} from "@/lib/coach-data";
import { getClientIntake } from "@/lib/coach-leads-data";
import {
  MIN_MANAGED_BUILD,
  getAssignment,
  listCoachPrograms,
  listCoachRoutines,
} from "@/lib/coach-library-data";
import { weighInPoints } from "@/lib/coach-overview.ts";
import { getCoachSharing } from "@/lib/coach-sharing.ts";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";
import { intakeOpenByDefault } from "@/lib/intake-link";

/**
 * Plan: the intake form they joined with, programming from the library,
 * the AI weekly summary and their profile. A converted lead's link
 * (/leads/{id}, lib/intake-link.ts) lands here with ?intake=1.
 */
export default async function ClientPlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<{ intake?: string }>;
}) {
  const { clientId } = await params;
  const { intake: intakeParam } = await searchParams;
  const session = await requireCoach();
  if (!(await verifyClientBelongsToCoach(session.coachId, clientId))) notFound();

  const [summary, profile, authEmails, sharing, assignment, libPrograms, libRoutines, intakeForm] =
    await Promise.all([
      getClientSummary(clientId, session.coachId),
      getUserProfile(clientId),
      getAuthEmails([clientId]),
      getCoachSharing(clientId),
      getAssignment(session.coachId, clientId),
      listCoachPrograms(session.coachId),
      listCoachRoutines(session.coachId),
      // The intake form they joined with (the coach's own record).
      getClientIntake(session.coachId, clientId),
    ]);
  if (!summary) notFound();

  // Profile's "Latest weigh-in": the newest one only.
  const latestLogs = sharing.body ? await getWeighIns(clientId, 1) : [];
  const latestPoint = weighInPoints(latestLogs)[0];
  const latestWeight = latestPoint ? latestPoint.weightLb : null;

  const displayName = getBestDisplayName(summary, profile);
  const email = getBestEmail(summary, authEmails.get(clientId));

  return (
    <>
      {/* ── Intake form they joined with (coach intake) ─────────────── */}
      {/* Open for a new client, or when a /leads link sent the coach here
          (lib/intake-link.ts). */}
      {intakeForm && (
        <details
          id="intake"
          open={intakeOpenByDefault({ asked: intakeParam === "1", joinedAt: intakeForm.joinedAt })}
          className={`mt-6 scroll-mt-6 ${CARD}`}
        >
          <summary className="cursor-pointer select-none flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-lg font-semibold">Intake form</span>
            <span className="text-xs text-zinc-500">
              {intakeForm.clearanceRecommended ? "Medical clearance recommended · " : ""}
              {intakeForm.submittedAt ? `sent ${new Date(intakeForm.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : ""}
            </span>
          </summary>
          <div className="mt-4">
            <LeadAnswers answers={intakeForm.answers} clearanceRecommended={intakeForm.clearanceRecommended} showContact={false} />
          </div>
        </details>
      )}

      {/* ── Programming: assign from the library (Phase 5b) ─────────── */}
      <section className={`mt-6 ${CARD}`}>
        <SectionTitle title="Programming" note="From your library" />
        {summary.planAssignError && (
          <p className="mb-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">
            The plan from their intake form wasn&apos;t assigned when they joined: {summary.planAssignError} Assign
            it below once that&apos;s fixed.
          </p>
        )}
        <ProgrammingPanel
          clientId={clientId}
          clientName={displayName}
          blocked={
            !sharing.workouts
              ? `${displayName} has Workouts sharing off. They can turn it on in Settings → Coach.`
              : (profile?.appBuild ?? 0) < MIN_MANAGED_BUILD
                ? `${displayName} needs to update Repflow to receive programs.`
                : null
          }
          programs={libPrograms.map((p) => ({
            id: p.id,
            name: p.name,
            version: p.version,
            detail: `${p.durationWeeks} weeks, ${p.schedule.filter((d) => d.routineIds.length > 0).length} days a week`,
          }))}
          routines={libRoutines.map((r) => ({
            id: r.id,
            name: r.name,
            version: r.version,
            detail: `${r.exercises.length} exercises`,
          }))}
          assignedProgram={
            assignment.program
              ? { id: assignment.program.programId, version: assignment.program.version }
              : null
          }
          assignedRoutines={assignment.routines.map((r) => ({ id: r.routineId, version: r.version }))}
        />
      </section>

      {/* ── AI weekly summary (AI summaries switch on) ──────────────── */}
      {sharing.aiSummaries && (
        <section className={`mt-6 ${CARD}`}>
          <SectionTitle title="Weekly summary" note="AI draft for you" />
          <WeeklySummaryPanel
            clientId={clientId}
            clientName={displayName}
            shares={[
              ...(sharing.workouts ? ["workouts"] : []),
              ...(sharing.body ? ["body"] : []),
              ...(sharing.nutrition ? ["nutrition"] : []),
              ...(sharing.checkins ? ["check-ins"] : []),
            ]}
          />
        </section>
      )}

      <section className={`mt-6 ${CARD}`}>
        <SectionTitle title="Profile" />
        <div className="grid gap-2 text-sm text-zinc-300 sm:grid-cols-2">
          <div>Name: {displayName}</div>
          <div>Email: {email}</div>
          <div>Age: {profile?.age ?? "N/A"}</div>
          <div>Username: {profile?.username ? `@${profile.username}` : "N/A"}</div>
          {sharing.body && <div>Latest weigh-in: {formatWeight(latestWeight)}</div>}
          <div>Connected: {formatShortDate(summary.linkedAt)}</div>
        </div>
      </section>
    </>
  );
}
