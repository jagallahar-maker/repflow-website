/**
 * Golf has no distance: app builds up to 39 saved a made-up one (4.75 mi
 * for a walking 18), which showed as the session's miles and in the
 * weekly charts. The app (build 40) and the functions ignore it the same way.
 */
export function withoutGolfDistance<
  T extends { activityType?: string; distanceMeters?: number | null },
>(s: T): T {
  return s.activityType === "golf" ? { ...s, distanceMeters: null } : s;
}
