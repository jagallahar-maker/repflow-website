import Link from "next/link";
import { notFound } from "next/navigation";
import { CARD, NotSharedStat, SectionTitle, Stat } from "@/components/client/ui";
import {
  DEFAULT_WEEKDAY,
  checkinLabel,
  checkinState,
} from "@/lib/coach-checkins.ts";
import {
  getActiveProgram,
  getActiveStrategy,
  getCheckins,
  getDailyIntake,
  getSessions,
  getWeighIns,
  loggedDaysLast7,
} from "@/lib/coach-client-data.ts";
import { getClientSummary, getUserProfile } from "@/lib/coach-data";
import { lastWorkoutDay, weeklyWorkoutStats } from "@/lib/coach-insights.ts";
import { relativeDay, weighInPoints } from "@/lib/coach-overview.ts";
import { isWeekdaySchedule, programAdherence, programWeek } from "@/lib/coach-programs.ts";
import { getCoachSharing } from "@/lib/coach-sharing.ts";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";
import { buildTakeaways, type Takeaway } from "@/lib/coach-takeaways.ts";
import { dayKey, goalEstimate, todayDay, trendRate, trendStatus, trendWeightAt } from "@/lib/trend.ts";

/**
 * Overview: is this client all right, and what needs doing.
 *
 * The reads here are deliberately small. Sessions come back "light" (no
 * exercises, no sets) because nothing on this tab opens a workout, and
 * food is 7 days rather than 28. Training and Nutrition pay for the
 * heavy versions when a coach actually asks for them.
 */
export default async function ClientOverviewPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const session = await requireCoach();
  if (!(await verifyClientBelongsToCoach(session.coachId, clientId))) notFound();

  const [summary, profile, sharing] = await Promise.all([
    getClientSummary(clientId, session.coachId),
    getUserProfile(clientId),
    getCoachSharing(clientId),
  ]);
  if (!summary) notFound();

  const today = todayDay(profile?.timeZone);

  const [logs, sessions, program, strategy, intake, checkins] = await Promise.all([
    sharing.body ? getWeighIns(clientId, 200) : Promise.resolve([]),
    sharing.workouts ? getSessions(clientId, 150, "light") : Promise.resolve([]),
    sharing.workouts ? getActiveProgram(clientId) : Promise.resolve(null),
    sharing.nutrition ? getActiveStrategy(clientId) : Promise.resolve(null),
    // 8, not 7: loggedDaysLast7 counts the 7 days before today, so a
    // 7-day window never loads the oldest of them.
    sharing.nutrition ? getDailyIntake(clientId, today, 8) : Promise.resolve(null),
    sharing.checkins ? getCheckins(clientId, 1) : Promise.resolve([]),
  ]);

  // ── Weight ──────────────────────────────────────────────────────────
  const points = weighInPoints(logs);
  const trend = trendRate(points, today);
  const trendWeight = trendWeightAt(points, today);
  const latestWeight = points.length ? points[0].weightLb : null;
  const currentWeight = trendWeight ?? latestWeight;
  const goalWeight =
    sharing.body && typeof profile?.goalWeight === "number" ? profile.goalWeight : null;
  const goalText =
    currentWeight != null
      ? goalEstimate({ goalWeightLb: goalWeight, currentWeightLb: currentWeight, trend, today })
      : null;
  const rate = trend?.lbPerWeek ?? null;

  // ── Training ────────────────────────────────────────────────────────
  const lastDay = lastWorkoutDay(sessions);
  const week = weeklyWorkoutStats(sessions, today);
  const adherence = program ? programAdherence(program, today, 4) : null;
  const weekdayProgram = program ? isWeekdaySchedule(program) : false;
  const progWeek = program ? programWeek(program, today) : null;
  const showProgramWeek = weekdayProgram && adherence != null;

  // ── Check-in and nutrition signals ──────────────────────────────────
  const checkinWeekday =
    typeof summary.checkinWeekday === "number" ? summary.checkinWeekday : DEFAULT_WEEKDAY;
  const checkinNow = checkinState(
    checkinWeekday,
    today,
    checkins.length ? { day: checkins[0].day, replied: checkins[0].replied } : null,
  );
  const logged7 = intake ? loggedDaysLast7(intake, today) : null;
  const strategyStatus =
    strategy && sharing.body && typeof strategy.goalRateLbPerWeek === "number"
      ? trendStatus(rate, strategy.goalRateLbPerWeek)
      : null;

  // Days into the Mon-Sun week, 1 on Monday. dayKey is "yyyy-MM-dd", and
  // parsing it with an explicit midnight keeps it a plain calendar date.
  const weekdayIndex = new Date(`${dayKey(today)}T00:00:00`).getDay();
  const daysIntoWeek = ((weekdayIndex + 6) % 7) + 1;

  const takeaways = buildTakeaways({
    today,
    daysIntoWeek,
    lastWorkoutDay: lastDay,
    week,
    adherence: adherence
      ? {
          planned: weekdayProgram ? adherence.thisWeek.planned : null,
          completed: adherence.thisWeek.completed,
          missed: adherence.thisWeek.missed,
        }
      : null,
    lbPerWeek: rate,
    strategyStatus,
    loggedDaysLast7: logged7,
    checkin: {
      kind: checkinNow.kind,
      replied: checkins.length ? checkins[0].replied : false,
    },
    workoutsShared: sharing.workouts,
  });

  return (
    <>
      <section className={`mt-6 ${CARD}`}>
        <div className="grid gap-2 sm:gap-3 grid-cols-2 lg:grid-cols-4">
          {sharing.body ? (
            <>
              <Stat
                label="Trend weight"
                value={currentWeight != null ? `${currentWeight.toFixed(1)} lb` : "--"}
                sub={
                  rate != null
                    ? `${rate > 0 ? "+" : ""}${rate.toFixed(2)} lb/wk (last 3 weeks)`
                    : trendWeight == null && latestWeight != null
                      ? "Latest weigh-in (no recent trend)"
                      : "Not enough weigh-ins for a rate"
                }
              />
              <Stat
                label="Goal weight"
                value={goalWeight != null ? `${goalWeight.toFixed(1)} lb` : "Not set"}
                sub={goalText ?? undefined}
              />
            </>
          ) : (
            <>
              <NotSharedStat label="Trend weight" />
              <NotSharedStat label="Goal weight" />
            </>
          )}

          {sharing.workouts ? (
            <>
              <Stat
                label="This week"
                value={
                  showProgramWeek
                    ? `${adherence.thisWeek.completed}/${adherence.thisWeek.planned} sessions`
                    : `${week.thisWeek} workout${week.thisWeek === 1 ? "" : "s"}`
                }
                sub={
                  showProgramWeek
                    ? `${adherence.thisWeek.missed > 0 ? `${adherence.thisWeek.missed} missed · ` : ""}${week.thisWeek} total workouts`
                    : `avg ${week.avgPrev4.toFixed(1)}/wk over the last 4 weeks`
                }
                warn={showProgramWeek && adherence.thisWeek.missed > 0}
              />
              <Stat
                label="Last workout"
                value={relativeDay(lastDay, today)}
                sub={
                  program
                    ? `${program.name ?? "Program"}${progWeek ? ` · week ${progWeek}` : ""}`
                    : "No active program"
                }
                warn={lastDay == null || today - lastDay >= 5}
              />
            </>
          ) : (
            <>
              <NotSharedStat label="This week" />
              <NotSharedStat label="Last workout" />
            </>
          )}
        </div>
      </section>

      {/* ── What changed ──────────────────────────────────────────────── */}
      {takeaways.length > 0 && (
        <section className={`mt-6 ${CARD}`}>
          <SectionTitle title="What changed" note="this week" />
          <ul className="space-y-2">
            {takeaways.map((t, i) => (
              <TakeawayRow key={i} takeaway={t} />
            ))}
          </ul>
        </section>
      )}

      {/* ── Where to go next ──────────────────────────────────────────── */}
      <section className={`mt-6 ${CARD}`}>
        <SectionTitle title="Next" />
        <div className="flex flex-wrap gap-2">
          {sharing.checkins && (
            <Jump
              href={`/clients/${clientId}/checkins`}
              label="Check-ins"
              note={checkinLabel(checkinNow)}
              warn={checkinNow.kind === "overdue"}
            />
          )}
          <Jump
            href={`/clients/${clientId}/messages`}
            label="Messages"
            note={
              (summary.unreadByCoach ?? 0) > 0
                ? `${summary.unreadByCoach} unread`
                : "Open thread"
            }
            warn={(summary.unreadByCoach ?? 0) > 0}
          />
          <Jump href={`/clients/${clientId}/plan`} label="Plan" note="Assign from library" />
          {sharing.workouts && (
            <Jump href={`/clients/${clientId}/training`} label="Training" note="History and charts" />
          )}
        </div>
      </section>
    </>
  );
}

function TakeawayRow({ takeaway }: { takeaway: Takeaway }) {
  const dot =
    takeaway.tone === "warn"
      ? "bg-amber-400"
      : takeaway.tone === "good"
        ? "bg-[#9EFD06]"
        : "bg-zinc-600";
  return (
    <li className="flex items-start gap-3 text-sm">
      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      <span className={takeaway.tone === "warn" ? "text-amber-200" : "text-zinc-300"}>
        {takeaway.text}
      </span>
    </li>
  );
}

function Jump({
  href,
  label,
  note,
  warn,
}: {
  href: string;
  label: string;
  note: string;
  warn?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-xl border px-4 py-3 transition hover:border-zinc-700 ${
        warn ? "border-amber-500/30" : "border-zinc-900"
      }`}
    >
      <div className={`text-sm font-semibold ${warn ? "text-amber-300" : ""}`}>{label}</div>
      <div className={`text-xs ${warn ? "text-amber-200/70" : "text-zinc-500"}`}>{note}</div>
    </Link>
  );
}
