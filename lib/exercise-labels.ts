/**
 * Display labels for the exercise catalog's codes (lib/exercise-catalog.ts):
 * muscle groups and subgroups, equipment, tracking. Shared by the coach
 * portal's exercise picker and the public /exercises pages.
 *
 * Doesn't import the catalog on purpose: client components (the /exercises
 * filter) import this file, and pulling the catalog in here would put every
 * exercise's how-to text in their bundle.
 */

/** The catalog's muscle groups, in the app's order. */
export const MUSCLE_GROUPS = ["chest", "back", "shoulders", "arms", "legs", "core"];

/** The catalog's equipment codes, in filter order, with their labels. */
export const EQUIPMENT_LABELS: Record<string, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbell",
  machine: "Machine",
  cable: "Cable",
  smithMachine: "Smith",
  kettlebell: "Kettlebell",
  band: "Band",
  bodyweight: "Bodyweight",
  other: "Other",
};

/** "midChest" → "Mid chest". */
export function humanize(s: string): string {
  const spaced = s.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced[0].toUpperCase() + spaced.slice(1);
}

export function equipmentLabel(e: string): string {
  return EQUIPMENT_LABELS[e] ?? humanize(e);
}

/**
 * A code as the app's info sheet labels it (`_label` in
 * exercise_info_sheet.dart): "midChest" → "Mid Chest", "smithMachine" →
 * "Smith Machine". The public /exercises pages use this, so they read like
 * the app; the portal picker keeps humanize / equipmentLabel.
 */
export function appLabel(code: string): string {
  const spaced = code.replace(/([a-z])([A-Z])/g, "$1 $2");
  return spaced[0].toUpperCase() + spaced.slice(1);
}

/** A muscle group's heading id on /exercises ("muscle-legs"). */
export const groupAnchor = (muscle: string) => `muscle-${muscle}`;

/** "Reps", "Time, each side", "Rounds and distance". */
export function trackingLabel(tracking: string, perSide?: boolean): string {
  const base =
    tracking === "reps"
      ? "Reps"
      : tracking === "timed"
        ? "Time"
        : tracking === "roundsDistance"
          ? "Rounds and distance"
          : appLabel(tracking);
  return perSide ? `${base}, each side` : base;
}
