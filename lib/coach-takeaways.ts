import type { DayNum, TrendStatus } from "@/lib/trend.ts";

/**
 * Plain sentences about a client, built from signals the client page
 * already computes. No new reads.
 *
 * The point: a coach with a dozen clients cannot read a dozen charts and
 * infer anything. The chart shows the shape; this says what changed.
 *
 * Rules only speak with enough behind them, like the app's own takeaways
 * (`insight_takeaways.dart`). Silence is a valid answer: no line is
 * better than a line that says "3 workouts this week" and nothing more.
 */

export type Takeaway = {
  /** warn: act on it. good: worth saying out loud. info: neutral. */
  tone: "warn" | "good" | "info";
  text: string;
};

export type TakeawayInput = {
  today: DayNum;
  /**
   * Days elapsed in the current Mon-Sun week, 1 on Monday through 7 on
   * Sunday. The frequency rule needs it: on a Monday every client has
   * done nearly nothing, and comparing that against a full-week average
   * calls everybody lazy. Null keeps that rule quiet.
   */
  daysIntoWeek: number | null;
  /** Last day they trained, or null. */
  lastWorkoutDay: DayNum | null;
  /** From weeklyWorkoutStats. */
  week: { thisWeek: number; avgPrev4: number };
  /** From programAdherence, this week's row. Null without a program. */
  adherence: { planned: number | null; completed: number; missed: number } | null;
  /** Weight change per week from trendRate, or null. */
  lbPerWeek: number | null;
  /** From trendStatus against the Strategy goal rate, or null. */
  strategyStatus: TrendStatus | null;
  /** Days with food logged in the last 7, or null when not shared. */
  loggedDaysLast7: number | null;
  /** From checkinState, plus whether the newest check-in has a reply. */
  checkin: { kind: string; replied: boolean } | null;
  /** True when they share workouts; without it most rules stay quiet. */
  workoutsShared: boolean;
};

/** From Friday on, the week is far enough along to judge. */
const WEEK_JUDGEABLE_FROM = 5;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function buildTakeaways(i: TakeawayInput): Takeaway[] {
  const out: Takeaway[] = [];

  // ── Training ───────────────────────────────────────────────────────
  if (i.workoutsShared) {
    const gap = i.lastWorkoutDay == null ? null : i.today - i.lastWorkoutDay;

    if (gap == null) {
      out.push({ tone: "warn", text: "No workouts logged yet." });
    } else if (gap >= 10) {
      out.push({ tone: "warn", text: `Nothing logged for ${plural(gap, "day")}.` });
    } else if (gap >= 5) {
      out.push({ tone: "warn", text: `Last trained ${plural(gap, "day")} ago.` });
    }

    // Only once there's a baseline worth comparing to, and only once
    // enough of this week has happened for the comparison to be fair.
    const lateEnough = i.daysIntoWeek != null && i.daysIntoWeek >= WEEK_JUDGEABLE_FROM;
    if (lateEnough && gap != null && gap < 10 && i.week.avgPrev4 >= 2) {
      const drop = i.week.avgPrev4 - i.week.thisWeek;
      if (drop >= 1.5) {
        out.push({
          tone: "warn",
          text: `${plural(i.week.thisWeek, "session")} this week, against ${i.week.avgPrev4.toFixed(1)} a week over the last month.`,
        });
      } else if (i.week.thisWeek - i.week.avgPrev4 >= 1.5) {
        out.push({
          tone: "good",
          text: `${plural(i.week.thisWeek, "session")} this week, up from ${i.week.avgPrev4.toFixed(1)} a week.`,
        });
      }
    }

    if (i.adherence && i.adherence.missed > 0) {
      out.push({
        tone: "warn",
        text: `${plural(i.adherence.missed, "planned session")} missed this week.`,
      });
    } else if (
      i.adherence &&
      i.adherence.planned != null &&
      i.adherence.planned > 0 &&
      i.adherence.completed >= i.adherence.planned
    ) {
      out.push({ tone: "good", text: "Every planned session done this week." });
    }
  }

  // ── Weight and Strategy ────────────────────────────────────────────
  const steady = i.lbPerWeek != null && Math.abs(i.lbPerWeek) < 0.05;

  if (i.strategyStatus === "wrongDirection") {
    out.push({
      tone: "warn",
      text:
        i.lbPerWeek == null
          ? "Weight is moving against the Strategy goal."
          : `Weight is moving the wrong way for their goal, ${formatRate(i.lbPerWeek)}.`,
    });
  } else if (i.strategyStatus === "behind" || i.strategyStatus === "drifting") {
    out.push({ tone: "warn", text: "Weight trend is off the Strategy goal rate." });
  } else if (i.strategyStatus === "onTrack") {
    out.push({
      tone: "good",
      text: steady
        ? "Weight holding steady, on plan."
        : i.lbPerWeek != null
          ? `Weight on plan at ${formatRate(i.lbPerWeek)}.`
          : "Weight on plan.",
    });
  }

  // ── Nutrition ──────────────────────────────────────────────────────
  if (i.loggedDaysLast7 != null) {
    if (i.loggedDaysLast7 === 0) {
      out.push({ tone: "warn", text: "No food logged in the last week." });
    } else if (i.loggedDaysLast7 <= 3) {
      out.push({
        tone: "warn",
        text: `Food logged on ${i.loggedDaysLast7} of the last 7 days.`,
      });
    } else if (i.loggedDaysLast7 === 7) {
      out.push({ tone: "good", text: "Food logged every day this week." });
    }
  }

  // ── Check-ins ──────────────────────────────────────────────────────
  if (i.checkin?.kind === "overdue") {
    out.push({ tone: "warn", text: "Check-in is overdue." });
  } else if (i.checkin?.kind === "received" && !i.checkin.replied) {
    out.push({ tone: "info", text: "New check-in waiting for a reply." });
  }

  return out;
}

/** "+0.45 lb a week". Callers handle the near-zero case themselves. */
function formatRate(lbPerWeek: number): string {
  const n = Math.abs(lbPerWeek).toFixed(2);
  return `${lbPerWeek > 0 ? "+" : "-"}${n} lb a week`;
}
