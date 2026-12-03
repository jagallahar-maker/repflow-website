"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  EQUIPMENT_LABELS,
  MUSCLE_GROUPS,
  appLabel,
  groupAnchor,
} from "@/lib/exercise-labels";

/**
 * What the index needs per exercise. No steps, cues or mistakes: those
 * stay on the detail pages, so this page's HTML isn't the whole catalog.
 */
export type IndexExercise = {
  id: string;
  name: string;
  muscle: string;
  subgroup: string | null;
  equipment: string;
  aliases: string[];
};

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
    on
      ? "border-brand bg-brand/10 text-brand"
      : "border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-white"
  }`;

/**
 * The /exercises list: search (names and aliases, like the coach portal's
 * picker), muscle group and equipment filters, and the exercises grouped
 * by muscle group. The server renders the unfiltered, grouped view, so the
 * page reads as a full index with JavaScript off.
 */
export default function ExerciseIndex({ exercises }: { exercises: IndexExercise[] }) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);

  // The app's group order, then any group a newer catalog adds.
  const muscles = useMemo(() => {
    const extra = [...new Set(exercises.map((e) => e.muscle))].filter(
      (m) => !MUSCLE_GROUPS.includes(m),
    );
    return [...MUSCLE_GROUPS.filter((m) => exercises.some((e) => e.muscle === m)), ...extra];
  }, [exercises]);

  const equipmentCodes = useMemo(() => {
    const present = new Set(exercises.map((e) => e.equipment));
    const known = Object.keys(EQUIPMENT_LABELS).filter((k) => present.has(k));
    return [...known, ...[...present].filter((k) => !(k in EQUIPMENT_LABELS))];
  }, [exercises]);

  const filtering = query.trim() !== "" || muscle !== null || equipment !== null;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (e: IndexExercise) =>
      (!muscle || e.muscle === muscle) &&
      (!equipment || e.equipment === equipment) &&
      (!q ||
        e.name.toLowerCase().includes(q) ||
        e.aliases.some((a) => a.toLowerCase().includes(q)));
    return muscles
      .map((m) => ({
        muscle: m,
        items: exercises
          .filter((e) => e.muscle === m && matches(e))
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .filter((g) => g.items.length > 0);
  }, [exercises, muscles, query, muscle, equipment]);

  const shown = groups.reduce((n, g) => n + g.items.length, 0);

  function clear() {
    setQuery("");
    setMuscle(null);
    setEquipment(null);
  }

  return (
    <div>
      <div className="space-y-4">
        <label htmlFor="exercise-search" className="sr-only">
          Search exercises
        </label>
        <input
          id="exercise-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, e.g. Romanian deadlift"
          autoComplete="off"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-white outline-none placeholder:text-zinc-600 focus:border-zinc-600"
        />
        <div role="group" aria-label="Muscle group" className="flex flex-wrap gap-2">
          <button type="button" className={chip(muscle === null)} aria-pressed={muscle === null} onClick={() => setMuscle(null)}>
            All muscles
          </button>
          {muscles.map((m) => (
            <button key={m} type="button" className={chip(muscle === m)} aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
              {appLabel(m)}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Equipment" className="flex flex-wrap gap-2">
          <button type="button" className={chip(equipment === null)} aria-pressed={equipment === null} onClick={() => setEquipment(null)}>
            All equipment
          </button>
          {equipmentCodes.map((k) => (
            <button key={k} type="button" className={chip(equipment === k)} aria-pressed={equipment === k} onClick={() => setEquipment(equipment === k ? null : k)}>
              {appLabel(k)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 flex min-h-8 flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-500" aria-live="polite">
        {filtering ? (
          <>
            <span>
              {shown} of {exercises.length} exercises
            </span>
            <button type="button" onClick={clear} className="text-zinc-300 underline-offset-4 hover:text-white hover:underline">
              Clear filters
            </button>
          </>
        ) : (
          <nav aria-label="Muscle groups" className="flex flex-wrap gap-x-5 gap-y-2">
            {groups.map((g) => (
              <a key={g.muscle} href={`#${groupAnchor(g.muscle)}`} className="transition hover:text-brand">
                {appLabel(g.muscle)} ({g.items.length})
              </a>
            ))}
          </nav>
        )}
      </div>

      {groups.length === 0 ? (
        <p className="mt-10 text-zinc-400">No exercises match.</p>
      ) : (
        groups.map((g) => (
          <section key={g.muscle} aria-labelledby={groupAnchor(g.muscle)} className="mt-12 scroll-mt-20">
            <h2 id={groupAnchor(g.muscle)} className="scroll-mt-24 text-2xl font-bold tracking-tight">
              {appLabel(g.muscle)}
            </h2>
            <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((e) => (
                <li key={e.id} className="border-b border-zinc-900">
                  <Link href={`/exercises/${e.id}`} className="group block py-3">
                    <span className="block font-medium text-white transition group-hover:text-brand">
                      {e.name}
                    </span>
                    <span className="block text-sm text-zinc-500">
                      {appLabel(e.subgroup ?? e.muscle)}
                      {e.equipment !== "other" ? ` · ${appLabel(e.equipment)}` : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
