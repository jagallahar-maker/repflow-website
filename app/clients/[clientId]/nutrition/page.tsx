import { notFound } from "next/navigation";
import { CARD, NotSharedSection, SectionTitle, Stat } from "@/components/client/ui";
import {
  getActiveStrategy,
  getDailyIntake,
  getWeighIns,
  loggedDaysLast7,
  type DayIntake,
  type StrategyDoc,
} from "@/lib/coach-client-data.ts";
import { getUserProfile } from "@/lib/coach-data";
import { weighInPoints } from "@/lib/coach-overview.ts";
import { getCoachSharing } from "@/lib/coach-sharing.ts";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";
import {
  formatDayShort,
  todayDay,
  trendRate,
  trendStatus,
  type DayNum,
  type TrendStatus,
} from "@/lib/trend.ts";

/**
 * Nutrition: the Strategy program and the food log. Reads 14 days of
 * food (the table's two weeks, which also holds the last-7 averages), and
 * weigh-ins only when there's a Strategy goal rate to judge the trend
 * against: the same 200 Overview reads, so both tabs agree on the status
 * (trendRate only looks at the last 21 days).
 */
export default async function ClientNutritionPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const session = await requireCoach();
  if (!(await verifyClientBelongsToCoach(session.coachId, clientId))) notFound();

  const [profile, sharing] = await Promise.all([getUserProfile(clientId), getCoachSharing(clientId)]);
  if (!sharing.nutrition) {
    return (
      <div className="mt-6">
        <NotSharedSection title="Nutrition & Strategy" what="food log and Strategy targets" />
      </div>
    );
  }

  const today = todayDay(profile?.timeZone);
  const [strategy, intake] = await Promise.all([
    getActiveStrategy(clientId),
    getDailyIntake(clientId, today, 14),
  ]);

  const goalRate =
    sharing.body && typeof strategy?.goalRateLbPerWeek === "number" ? strategy.goalRateLbPerWeek : null;
  const logs = goalRate != null ? await getWeighIns(clientId, 200) : [];
  const rate = goalRate != null ? (trendRate(weighInPoints(logs), today)?.lbPerWeek ?? null) : null;
  const status: TrendStatus | null = goalRate != null ? trendStatus(rate, goalRate) : null;

  return (
    <NutritionSection
      strategy={strategy}
      intake={intake}
      today={today}
      status={status}
      bodyShared={sharing.body}
    />
  );
}

// ── Pieces ──────────────────────────────────────────────────────────────

const STATUS_TEXT: Record<TrendStatus, string> = {
  notEnoughData: "Not enough weigh-ins yet",
  onTrack: "On track",
  ahead: "Ahead of plan",
  behind: "Behind plan",
  wrongDirection: "Wrong direction",
  drifting: "Drifting",
};

function NutritionSection({
  strategy,
  intake,
  today,
  status,
  bodyShared,
}: {
  strategy: StrategyDoc | null;
  intake: Map<DayNum, DayIntake>;
  today: DayNum;
  status: TrendStatus | null;
  bodyShared: boolean;
}) {
  const target = strategy?.currentCalorieTarget ?? null;
  const logged7 = loggedDaysLast7(intake, today);
  const last7 = Array.from({ length: 7 }, (_, i) => intake.get(today - 7 + i)).filter(
    (d): d is DayIntake => d != null && d.kcal > 0,
  );
  const avgKcal = last7.length ? last7.reduce((a, d) => a + d.kcal, 0) / last7.length : null;
  const avgProtein = last7.length ? last7.reduce((a, d) => a + d.protein, 0) / last7.length : null;
  const rate = strategy?.goalRateLbPerWeek;
  const days = Array.from({ length: 14 }, (_, i) => today - i);
  const maxKcal = Math.max(target ?? 0, ...days.map((d) => intake.get(d)?.kcal ?? 0), 1);
  const statusWarn = status === "wrongDirection" || status === "behind" || status === "drifting";

  return (
    <section className={`mt-6 ${CARD}`}>
      <SectionTitle title="Nutrition & Strategy" note="from the client's food log" />
      <div className="grid gap-2 sm:gap-3 grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Strategy"
          value={strategy ? (strategy.name ?? "Active program") : "None"}
          sub={
            strategy
              ? `${rate != null ? `goal ${rate > 0 ? "+" : ""}${rate.toFixed(2)} lb/wk` : ""}${
                  strategy.currentTdeeEstimate ? ` · TDEE ${Math.round(strategy.currentTdeeEstimate)}` : ""
                }`
              : "No active Diet → Strategy program"
          }
        />
        <Stat
          label="Daily target"
          value={target != null ? `${Math.round(target)} kcal` : "--"}
          sub={
            strategy
              ? `P ${Math.round(strategy.currentProteinTarget ?? 0)} · C ${Math.round(strategy.currentCarbsTarget ?? 0)} · F ${Math.round(strategy.currentFatTarget ?? 0)} g`
              : undefined
          }
        />
        <Stat
          label="Last 7 days"
          value={avgKcal != null ? `${Math.round(avgKcal)} kcal` : "--"}
          sub={`avg on ${logged7}/7 logged days${avgProtein != null ? ` · ${Math.round(avgProtein)} g protein` : ""}`}
          warn={logged7 < 4}
        />
        <Stat
          label="Status"
          value={status ? STATUS_TEXT[status] : "--"}
          sub={
            !strategy
              ? undefined
              : bodyShared
                ? "weight trend vs goal rate (same as the app)"
                : "Needs body sharing"
          }
          warn={statusWarn}
        />
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500">
              <th className="py-1.5 font-medium">Day</th>
              <th className="py-1.5 font-medium text-right">kcal</th>
              <th className="py-1.5 font-medium pl-3 w-1/2">vs target</th>
              <th className="py-1.5 font-medium text-right">Protein</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {days.map((d) => {
              const t = intake.get(d);
              const kcal = t?.kcal ?? 0;
              return (
                <tr key={d} className={kcal > 0 ? "" : "text-zinc-600"}>
                  <td className="py-1.5 pr-2 whitespace-nowrap">
                    {d === today ? "Today" : formatDayShort(d)}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">
                    {kcal > 0 ? Math.round(kcal) : "--"}
                  </td>
                  <td className="py-1.5 pl-3">
                    <div className="relative h-2 rounded-full bg-zinc-900 overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-[#9EFD06]"
                        style={{ width: `${(kcal / maxKcal) * 100}%`, opacity: kcal > 0 ? 0.85 : 0 }}
                      />
                      {target != null && (
                        <div
                          className="absolute inset-y-0 w-0.5 bg-white/60"
                          style={{ left: `${(target / maxKcal) * 100}%` }}
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-1.5 text-right tabular-nums text-zinc-400">
                    {kcal > 0 ? `${Math.round(t!.protein)} g` : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-zinc-500">
          White line = daily calorie target. Today may be incomplete;
          supplements aren&apos;t counted as food.
        </p>
      </div>
    </section>
  );
}
