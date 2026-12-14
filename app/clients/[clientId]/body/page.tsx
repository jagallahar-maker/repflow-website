import { notFound } from "next/navigation";
import CoachSharedMediaSection from "@/components/CoachSharedMediaSection";
import MeasurementsPanel, { type MeasurementSite } from "@/components/MeasurementsPanel";
import WeightTrendChart, { type TrendDay } from "@/components/charts/WeightTrendChart";
import { CARD, LIME, NotSharedSection, SectionTitle, Stat } from "@/components/client/ui";
import {
  MEASUREMENT_SITES,
  getBodyFatLogs,
  getGoals,
  getMeasurements,
  getSessions,
  getWeighIns,
} from "@/lib/coach-client-data.ts";
import { getUserProfile } from "@/lib/coach-data";
import { evaluateGoal, formatGoalValue, goalTitle, type GoalRow } from "@/lib/coach-goals.ts";
import { weighInPoints } from "@/lib/coach-overview.ts";
import { getCoachSharing } from "@/lib/coach-sharing.ts";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";
import { dailyTrend, dayKey, formatDay, todayDay, trendWeightAt } from "@/lib/trend.ts";

/**
 * Body: weight, measurements, body fat and goals, and the photos and
 * videos the client shares. Workouts are read only when a goal counts
 * them (workouts per week: the light read; a lift goal: the full one).
 */
export default async function ClientBodyPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const session = await requireCoach();
  if (!(await verifyClientBelongsToCoach(session.coachId, clientId))) notFound();

  const [profile, sharing] = await Promise.all([getUserProfile(clientId), getCoachSharing(clientId)]);
  const today = todayDay(profile?.timeZone);

  const [logs, measurements, bodyFat, goalDocs] = await Promise.all([
    sharing.body ? getWeighIns(clientId, 1500) : Promise.resolve([]),
    sharing.body ? getMeasurements(clientId) : Promise.resolve([]),
    sharing.body ? getBodyFatLogs(clientId) : Promise.resolve([]),
    sharing.body ? getGoals(clientId) : Promise.resolve([]),
  ]);
  const liftGoal = goalDocs.some((g) => g.type === "lift");
  const workoutGoal = liftGoal || goalDocs.some((g) => g.type === "workoutsPerWeek");
  const sessions =
    sharing.workouts && workoutGoal
      ? await getSessions(clientId, 300, liftGoal ? "full" : "light")
      : [];

  // ── Weight ──────────────────────────────────────────────────────────
  const points = weighInPoints(logs);
  const trendWeight = trendWeightAt(points, today);
  const latestWeight = points.length ? points[0].weightLb : null;
  const currentWeight = trendWeight ?? latestWeight;
  const goalWeight =
    sharing.body && typeof profile?.goalWeight === "number" ? profile.goalWeight : null;
  const daily = dailyTrend(points, today);
  const chartDays: TrendDay[] = daily.map((d) => [
    d.day,
    d.weighInLb == null ? null : Math.round(d.weighInLb * 10) / 10,
    d.weighIns,
    d.trend == null ? null : Math.round(d.trend * 100) / 100,
  ]);
  const trendByDay: Record<string, number> = {};
  for (const d of daily) {
    if (d.trend != null) trendByDay[dayKey(d.day)] = Math.round(d.trend * 10) / 10;
  }

  // ── Measurements ────────────────────────────────────────────────────
  const measurementSites: MeasurementSite[] = MEASUREMENT_SITES.map(({ key, name }) => {
    const entries = measurements.filter((m) => m.bodyPart === key);
    const pts = entries.map((m) => ({ day: m.day, weightLb: m.inches }));
    const latest = entries.length ? entries[entries.length - 1] : null;
    return {
      key,
      name,
      latest: latest?.inches ?? null,
      sinceStart: entries.length >= 2 ? latest!.inches - entries[0].inches : null,
      entries: entries.length,
      lastDay: latest ? formatDay(latest.day) : null,
      days: dailyTrend(pts, today).map(
        (d): TrendDay => [
          d.day,
          d.weighInLb == null ? null : Math.round(d.weighInLb * 100) / 100,
          d.weighIns,
          d.trend == null ? null : Math.round(d.trend * 100) / 100,
        ],
      ),
    };
  });

  // ── Body fat and goals ──────────────────────────────────────────────
  const latestFat = bodyFat.length ? bodyFat[bodyFat.length - 1] : null;
  const leanMass =
    latestFat && currentWeight != null ? currentWeight * (1 - latestFat.percent / 100) : null;
  const goals = goalDocs.slice();
  // Same as the app: the weight goal exists whenever goalWeight is set.
  if (goalWeight != null && !goals.some((g) => g.type === "weight")) {
    const first = points.length ? points[points.length - 1] : null;
    goals.unshift({ id: "weight", type: "weight", startValue: first?.weightLb });
  }
  const goalRows: GoalRow[] = goals.map((g) =>
    evaluateGoal(g, {
      today,
      weights: points,
      goalWeight,
      bodyFat,
      measurements,
      sessions: sharing.workouts ? sessions : null,
    }),
  );
  const siteName = (key: string) => MEASUREMENT_SITES.find((s) => s.key === key)?.name ?? key;

  return (
    <>
      {/* ── Weight chart ───────────────────────────────────────────── */}
      {sharing.body ? (
        <section className={`mt-6 ${CARD}`}>
          <SectionTitle title="Body weight" note="7-day trend, same math as the app" />
          <WeightTrendChart days={chartDays} goal={goalWeight} today={today} />
        </section>
      ) : (
        <div className="mt-6">
          <NotSharedSection title="Body weight" what="weigh-ins and goal weight" />
        </div>
      )}

      {/* ── Measurements ───────────────────────────────────────────── */}
      {sharing.body && (
        <section className={`mt-6 ${CARD}`}>
          <SectionTitle title="Measurements" note="inches · change since first entry" />
          <MeasurementsPanel sites={measurementSites} today={today} />
        </section>
      )}

      {/* ── Body fat & goals ───────────────────────────────────────── */}
      {sharing.body && (latestFat || goalRows.length > 0) && (
        <section className={`mt-6 ${CARD}`}>
          <SectionTitle title="Body fat & goals" note="from the client's Body tab" />
          {latestFat && (
            <div className="grid grid-cols-3 gap-3 mb-4">
              <Stat
                label="Body fat"
                value={`${latestFat.percent.toFixed(1)}%`}
                sub={`${latestFat.method === "navy" ? "US Navy estimate" : "Entered"} · ${formatDay(latestFat.day)}`}
              />
              <Stat
                label="Lean mass"
                value={leanMass != null ? `${leanMass.toFixed(1)} lb` : "--"}
                sub={currentWeight != null ? `at ${currentWeight.toFixed(1)} lb` : undefined}
              />
              <Stat
                label="Since first"
                value={
                  bodyFat.length >= 2
                    ? `${(latestFat.percent - bodyFat[0].percent) > 0 ? "+" : ""}${(latestFat.percent - bodyFat[0].percent).toFixed(1)} pts`
                    : "--"
                }
                sub={`${bodyFat.length} entr${bodyFat.length === 1 ? "y" : "ies"}`}
              />
            </div>
          )}
          {goalRows.length > 0 && (
            <ul className="space-y-3">
              {goalRows.map((row) => (
                <li key={row.goal.id}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold truncate">{goalTitle(row.goal, siteName)}</span>
                    <span className={row.achieved ? LIME : "text-zinc-400"}>
                      {row.achieved
                        ? row.goal.type === "workoutsPerWeek" ? "Met this week" : "Achieved"
                        : `${Math.round(row.progress * 100)}%`}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-[#9EFD06]"
                      style={{ width: `${Math.round(row.progress * 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {row.missing
                      ? `Target ${formatGoalValue(row.target, row.unit)} · ${row.missing}`
                      : row.goal.type === "workoutsPerWeek"
                        ? `${row.current ?? 0} of ${row.target} this week${row.weekAll !== row.weekLive ? ` (${row.weekLive} live, ${row.weekAll} incl. logged later)` : ""}`
                        : `${formatGoalValue(row.start, row.unit)} → ${formatGoalValue(row.current, row.unit)} → ${formatGoalValue(row.target, row.unit)}`}
                    {row.goal.targetDay != null ? ` · by ${formatDay(row.goal.targetDay)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ── Shared photos and videos ───────────────────────────────── */}
      <div className="mt-6">
        <CoachSharedMediaSection
          clientId={clientId}
          trendByDay={trendByDay}
          photosShared={sharing.photos}
          videosShared={sharing.videos}
        />
      </div>
    </>
  );
}
