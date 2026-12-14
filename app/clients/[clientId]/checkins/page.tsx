import Link from "next/link";
import { notFound } from "next/navigation";
import CheckinDaySelect from "@/components/CheckinDaySelect";
import { CARD, LIME, NotSharedSection, Stat } from "@/components/client/ui";
import {
  ADHERENCE_LABELS,
  DEFAULT_WEEKDAY,
  STRATEGY_STATUS_LABELS,
  checkinLabel,
  checkinState,
} from "@/lib/coach-checkins.ts";
import { getCheckinPhotoUrls, getCheckins } from "@/lib/coach-client-data.ts";
import { getClientSummary, getUserProfile } from "@/lib/coach-data";
import { getCoachSharing } from "@/lib/coach-sharing.ts";
import { requireCoach, verifyClientBelongsToCoach } from "@/lib/coach-session";
import { formatDay, todayDay } from "@/lib/trend.ts";

/**
 * Check-ins: the last 12, the due day, and Reply, which opens the
 * Messages tab with the reply set up.
 */
export default async function ClientCheckinsPage({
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
  if (!sharing.checkins) {
    return (
      <div className="mt-6">
        <NotSharedSection title="Check-ins" what="weekly check-ins" />
      </div>
    );
  }

  const today = todayDay(profile?.timeZone);
  const checkins = await getCheckins(clientId, 12);
  const photoUrls = await getCheckinPhotoUrls(
    clientId,
    checkins.slice(0, 4).flatMap((c) => c.photoIds),
  );
  const checkinWeekday =
    typeof summary.checkinWeekday === "number" ? summary.checkinWeekday : DEFAULT_WEEKDAY;
  const checkinNow = checkinState(
    checkinWeekday,
    today,
    checkins.length ? { day: checkins[0].day, replied: checkins[0].replied } : null,
  );

  return (
    <section className={`mt-6 ${CARD}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
        <h2 className="text-lg font-semibold">
          Check-ins{" "}
          <span
            className={`ml-2 align-middle text-xs px-2 py-0.5 rounded-full border ${
              checkinNow.kind === "overdue"
                ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                : checkinNow.kind === "received"
                  ? "border-[#9EFD06]/30 bg-[#9EFD06]/10 text-[#9EFD06]"
                  : "border-zinc-700 text-zinc-400"
            }`}
          >
            {checkinLabel(checkinNow)}
          </span>
        </h2>
        <CheckinDaySelect clientId={clientId} weekday={checkinWeekday} />
      </div>
      {checkins.length === 0 ? (
        <p className="text-sm text-zinc-500">No check-ins yet.</p>
      ) : (
        <ul className="space-y-4">
          {checkins.map((c) => (
            <li key={c.id} className="rounded-xl border border-zinc-900 bg-black p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{formatDay(c.day)}</span>
                <span className="text-xs text-zinc-500">
                  {c.replied ? "Replied · " : ""}
                  <Link
                    href={`/clients/${clientId}/messages?reply=${encodeURIComponent(c.id)}`}
                    className={LIME}
                  >
                    Reply
                  </Link>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
                <Stat
                  label="Weight"
                  value={c.weightLb != null ? `${c.weightLb.toFixed(1)} lb` : "--"}
                  sub={
                    c.trendWeightLb != null
                      ? `trend ${c.trendWeightLb.toFixed(1)}${c.trendLbPerWeek != null ? ` · ${c.trendLbPerWeek > 0 ? "+" : ""}${c.trendLbPerWeek.toFixed(2)} lb/wk` : ""}`
                      : undefined
                  }
                />
                <Stat label="Sleep · energy · stress" value={`${c.sleep} · ${c.energy} · ${c.stress}`} sub="1–5" />
                <Stat
                  label="Training · nutrition"
                  value={`${(ADHERENCE_LABELS[c.trainingAdherence] ?? "--").split(" ")[0]} · ${(ADHERENCE_LABELS[c.nutritionAdherence] ?? "--").split(" ")[0]}`}
                  sub="sessions / days on plan"
                />
                {sharing.nutrition && c.strategyStatus ? (
                  <Stat
                    label="Strategy then"
                    value={STRATEGY_STATUS_LABELS[c.strategyStatus] ?? c.strategyStatus}
                    sub={
                      c.strategyGoalRate != null
                        ? `goal ${c.strategyGoalRate > 0 ? "+" : ""}${c.strategyGoalRate.toFixed(2)} lb/wk`
                        : undefined
                    }
                  />
                ) : (
                  <Stat label="Strategy then" value="--" sub={sharing.nutrition ? "no program" : "nutrition not shared"} />
                )}
              </div>
              {[
                ["Wins", c.wins],
                ["Struggles", c.struggles],
                ["Questions", c.questions],
              ].map(([k, v]) =>
                v ? (
                  <p key={k} className="mt-2 text-sm text-zinc-300 whitespace-pre-wrap break-words">
                    <span className="text-zinc-500">{k}: </span>
                    {v}
                  </p>
                ) : null,
              )}
              {c.photoIds.some((id) => photoUrls[id]) && (
                <div className="mt-2 flex gap-2 overflow-x-auto">
                  {c.photoIds
                    .filter((id) => photoUrls[id])
                    .map((id) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={id} src={photoUrls[id]} alt="Check-in photo" className="h-32 rounded-lg object-cover" />
                    ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
