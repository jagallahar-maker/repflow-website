import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { withoutGolfDistance } from "@/lib/golf-distance.ts";

// ---------- Types ----------

export type ClientSummaryDoc = {
  clientId?: string;
  coachId?: string;
  displayName?: string;
  email?: string;
  status?: string;
  currentWeight?: number;
  goalWeight?: number;
  workoutsThisWeek?: number;
  lastWorkoutAt?: string | { toDate?: () => Date } | null;
  linkedAt?: string | { toDate?: () => Date } | null;
  unlinkedAt?: string | { toDate?: () => Date } | null;
  endedAt?: string | { toDate?: () => Date } | null;
  /** "coach" when the coach ended it (endClientRelationship). */
  endedBy?: string;
  /** The coach allowed them to reconnect with the invite code (allowClientReconnect). */
  reconnectAllowed?: boolean;
  /** Wall-clock (client timezone) time of the coach's last visit. */
  coachLastViewedLocal?: string;
  /** Check-in weekday, 1 = Mon … 7 = Sun (setClientCheckinDay). */
  checkinWeekday?: number;
  /** Kept by functions/src/coachMessages.ts. */
  unreadByCoach?: number;
  /** Why an intake lead's plan wasn't assigned when they joined (cleared on assign). */
  planAssignError?: string;
  lastMessageFrom?: string;
  createdAt?: string | { toDate?: () => Date } | null;
  updatedAt?: string | { toDate?: () => Date } | null;
};

/** The live fields the portal reads from users/{uid} (see PROFILE_FIELDS). */
export type UserProfileDoc = {
  /** The app stores the athlete's name as `name`. */
  name?: string;
  /** IANA time zone saved by the app (build 20+), e.g. "America/Chicago". */
  timeZone?: string;
  /** The app build (build 21+ saves it); coach programs need >= 21. */
  appBuild?: number;
  username?: string;
  displayName?: string;
  currentWeight?: number;
  goalWeight?: number;
  coachId?: string;
  coachStatus?: string;
  coachDisplayName?: string;
  firstName?: string;
  lastName?: string;
  age?: number;
};

export type BodyweightLogDoc = {
  id?: string;
  weight?: number;
  logDate?: string;
  createdAt?: string;
  updatedAt?: string;
  notes?: string | null;
  userId?: string;
};

export type ExerciseSet = {
  reps?: number;
  weightLb?: number;
  setNumber?: number;
  isCompleted?: boolean;
};

export type Exercise = {
  exerciseId?: string;
  exerciseName?: string;
  equipment?: string;
  primaryMuscleGroup?: string;
  sets?: ExerciseSet[];
};

export type ActivitySessionDoc = {
  id?: string;
  activityType?: string;
  category?: string;
  completed?: boolean;
  calories?: number | null;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  startTime?: string;
  endTime?: string;
  createdAt?: string;
  updatedAt?: string;
  workoutName?: string | null;
  source?: string;
  totalSets?: number | null;
  totalVolume?: number | null;
  userId?: string;
  exercises?: Exercise[] | null;
};

export type ClientCardData = {
  id: string;
  summary: ClientSummaryDoc;
  profile: UserProfileDoc | null;
  latestWeight: number | null;
  weightChange: number | null;
  lastWorkoutDate: string | null;
  workoutsLast7Days: number;
  strengthLast7Days: number;
  cardioLast7Days: number;
};

// ---------- Coach-scoped fetchers ----------

export async function getCoachClients(
  coachId: string,
): Promise<Array<{ id: string } & ClientSummaryDoc>> {
  const snapshot = await adminDb
    .collection("coaches")
    .doc(coachId)
    .collection("clients")
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as ClientSummaryDoc),
  }));
}

export async function getClientSummary(
  clientId: string,
  coachId: string,
): Promise<ClientSummaryDoc | null> {
  const doc = await adminDb
    .collection("coaches")
    .doc(coachId)
    .collection("clients")
    .doc(clientId)
    .get();

  if (!doc.exists) return null;
  return doc.data() as ClientSummaryDoc;
}

// ---------- User-scoped fetchers ----------

/**
 * Only these fields are read from users/{uid}: the rest of the profile
 * (settings, safety flags…) never reaches the portal. Read live, so name
 * and goal weight are never the stale copies made on the roster doc at
 * link time. No email: profiles don't keep one (other athletes can read
 * them); it comes from Firebase Auth (getAuthEmails).
 */
const PROFILE_FIELDS = [
  "name",
  "username",
  "displayName",
  "firstName",
  "lastName",
  "age",
  "currentWeight",
  "goalWeight",
  "coachId",
  "coachStatus",
  "coachDisplayName",
  "timeZone",
  "appBuild",
];

export async function getUserProfile(
  clientId: string,
): Promise<UserProfileDoc | null> {
  const [doc] = await adminDb.getAll(adminDb.collection("users").doc(clientId), {
    fieldMask: PROFILE_FIELDS,
  });
  if (!doc?.exists) return null;
  return doc.data() as UserProfileDoc;
}

export async function getRecentBodyweightLogs(
  clientId: string,
  limit = 10,
): Promise<BodyweightLogDoc[]> {
  const snapshot = await adminDb
    .collection("users")
    .doc(clientId)
    .collection("bodyweight_logs")
    .orderBy("logDate", "desc")
    .limit(limit)
    .get();

  return snapshot.docs.map((doc) => doc.data() as BodyweightLogDoc);
}

export async function getRecentActivitySessions(
  clientId: string,
  limit = 25,
): Promise<ActivitySessionDoc[]> {
  const snapshot = await adminDb
    .collection("users")
    .doc(clientId)
    .collection("activity_sessions")
    .orderBy("startTime", "desc")
    .limit(limit)
    .get();

  return snapshot.docs.map((doc) => withoutGolfDistance(doc.data() as ActivitySessionDoc));
}

// ---------- Per-client aggregation for cards ----------

export async function getClientCardData(
  clientId: string,
  summary: ClientSummaryDoc,
): Promise<ClientCardData> {
  const [bodyweightLogs, activitySessions, profile] = await Promise.all([
    getRecentBodyweightLogs(clientId, 10),
    getRecentActivitySessions(clientId, 25),
    getUserProfile(clientId),
  ]);

  return {
    id: clientId,
    summary,
    profile,
    latestWeight:
      getLatestWeight(bodyweightLogs) ?? profile?.currentWeight ?? null,
    weightChange: getWeightChangeFromOldest(bodyweightLogs),
    lastWorkoutDate: getLastWorkoutDate(activitySessions),
    workoutsLast7Days: getSevenDayWorkoutCount(activitySessions),
    strengthLast7Days: getSevenDayStrengthCount(activitySessions),
    cardioLast7Days: getSevenDayCardioCount(activitySessions),
  };
}

// ---------- Display helpers ----------

export function getBestDisplayName(
  summary: ClientSummaryDoc | null,
  profile: UserProfileDoc | null,
) {
  const fullName = [profile?.firstName, profile?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    profile?.name?.trim() ||
    profile?.displayName ||
    fullName ||
    summary?.displayName ||
    "Unnamed Client"
  );
}

/**
 * Sign-in emails from Firebase Auth, by uid. getUsers takes at most 100
 * identifiers per call. Missing accounts (or a failed lookup) are simply
 * absent: getBestEmail falls back to the roster copy.
 */
export async function getAuthEmails(uids: string[]): Promise<Map<string, string>> {
  const emails = new Map<string, string>();
  const unique = [...new Set(uids.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 100) {
    const batch = unique.slice(i, i + 100);
    try {
      const { users } = await adminAuth.getUsers(batch.map((uid) => ({ uid })));
      for (const u of users) if (u.email) emails.set(u.uid, u.email);
    } catch (e) {
      console.error("auth email lookup failed", e);
    }
  }
  return emails;
}

/** The sign-in email, else the copy made on the roster doc at link time. */
export function getBestEmail(
  summary: ClientSummaryDoc | null,
  authEmail: string | null | undefined,
) {
  return authEmail || summary?.email || "No email";
}

// ---------- Date helpers ----------

export function parseDate(
  value?: string | { toDate?: () => Date } | null,
): Date | null {
  if (!value) return null;

  // Handle Firestore Timestamp objects
  if (typeof value === "object" && typeof value.toDate === "function") {
    try {
      return value.toDate() ?? null;
    } catch {
      return null;
    }
  }

  if (typeof value === "string") {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date;
  }

  return null;
}

export function formatDate(value?: string | { toDate?: () => Date } | null) {
  const date = parseDate(value);
  if (!date) return typeof value === "string" ? value : "N/A";
  return date.toLocaleString();
}

export function formatShortDate(
  value?: string | { toDate?: () => Date } | null,
) {
  const date = parseDate(value);
  if (!date) return typeof value === "string" ? value : "N/A";
  return date.toLocaleDateString();
}

export function formatRelativeDate(
  value?: string | { toDate?: () => Date } | null,
) {
  const date = parseDate(value);
  if (!date) return "Never";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  if (diffDays < 0) return date.toLocaleDateString();
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return date.toLocaleDateString();
}

export function isWithinLastDays(
  value?: string | { toDate?: () => Date } | null,
  days = 7,
) {
  const date = parseDate(value);
  if (!date) return false;

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const maxMs = days * 24 * 60 * 60 * 1000;

  return diffMs >= 0 && diffMs <= maxMs;
}

// ---------- Format helpers ----------

export function formatDuration(seconds?: number | null) {
  if (!seconds || seconds <= 0) return "N/A";

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes} min`;
}

export function formatDistanceMiles(distanceMeters?: number | null) {
  if (!distanceMeters || distanceMeters <= 0) return "N/A";
  return `${(distanceMeters / 1609.34).toFixed(2)} mi`;
}

export function formatCalories(calories?: number | null) {
  if (calories == null) return "N/A";
  return `${Math.round(calories)} kcal`;
}

export function formatWeight(weight?: number | null) {
  if (weight == null) return "N/A";
  return `${weight} lb`;
}

export function formatWeightChange(change?: number | null) {
  if (change == null) return "N/A";
  if (change === 0) return "0.0 lb";

  const prefix = change > 0 ? "+" : "";
  return `${prefix}${change.toFixed(1)} lb`;
}

// ---------- Session helpers ----------

export function getSessionTitle(session: ActivitySessionDoc) {
  return (
    session.workoutName ||
    session.activityType ||
    session.category ||
    "Activity Session"
  );
}

export function getSessionSubtitle(session: ActivitySessionDoc) {
  if (session.category === "strength") {
    return `Strength Workout • ${session.totalSets ?? 0} sets • ${session.totalVolume ?? 0} lb volume`;
  }

  if (session.category === "cardio") {
    return `Cardio • ${formatDistanceMiles(session.distanceMeters)} • ${formatDuration(session.durationSeconds)}`;
  }

  return session.activityType || "Activity";
}

export function getCompletedExercisesCount(session: ActivitySessionDoc) {
  if (!session.exercises || !Array.isArray(session.exercises)) return 0;
  return session.exercises.length;
}

// ---------- Aggregation helpers ----------

export function getSevenDayWorkoutCount(sessions: ActivitySessionDoc[]) {
  return sessions.filter(
    (session) => session.completed && isWithinLastDays(session.startTime, 7),
  ).length;
}

export function getSevenDayStrengthCount(sessions: ActivitySessionDoc[]) {
  return sessions.filter(
    (session) =>
      session.completed &&
      session.category === "strength" &&
      isWithinLastDays(session.startTime, 7),
  ).length;
}

export function getSevenDayCardioCount(sessions: ActivitySessionDoc[]) {
  return sessions.filter(
    (session) =>
      session.completed &&
      session.category === "cardio" &&
      isWithinLastDays(session.startTime, 7),
  ).length;
}

export function getLastWorkoutDate(sessions: ActivitySessionDoc[]) {
  const latestCompleted = sessions.find((session) => session.completed);
  return latestCompleted?.startTime || latestCompleted?.createdAt || null;
}

export function getLatestWeight(logs: BodyweightLogDoc[]) {
  return logs[0]?.weight ?? null;
}

export function getWeightChangeFromOldest(logs: BodyweightLogDoc[]) {
  if (logs.length < 2) return null;

  const latest = logs[0]?.weight;
  const oldest = logs[logs.length - 1]?.weight;

  if (latest == null || oldest == null) return null;

  return latest - oldest;
}

// ---------- Status helpers ----------

export function getStatusColor(status?: string) {
  const normalized = (status || "").toLowerCase();

  if (normalized === "active") return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
  if (normalized === "inactive") return "bg-zinc-700/40 text-zinc-400 border-zinc-700";
  if (normalized === "pending") return "bg-amber-500/20 text-amber-400 border-amber-500/30";
  if (normalized === "paused") return "bg-blue-500/20 text-blue-400 border-blue-500/30";

  return "bg-zinc-700/40 text-zinc-400 border-zinc-700";
}