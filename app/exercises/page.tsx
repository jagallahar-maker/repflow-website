import type { Metadata } from "next";
import ExerciseIndex, { type IndexExercise } from "@/components/exercises/ExerciseIndex";
import { EXERCISE_CATALOG } from "@/lib/exercise-catalog";

/*
 * The public exercise library: every exercise in lib/exercise-catalog.ts
 * (generated from the app; same ids). The catalog is pinned at the build
 * the server catalogs use (ExerciseLibrary.serverCatalogBuild in the app),
 * so this page shows what the oldest supported app build can show. Don't
 * regenerate it just for a bigger count here.
 */

const COUNT = EXERCISE_CATALOG.length;

export const metadata: Metadata = {
  title: "Exercise library",
  description: `Step-by-step instructions, cues and common mistakes for all ${COUNT} exercises in Repflow, with the muscles each one works and the equipment it uses.`,
  alternates: { canonical: "/exercises" },
};

/** The filter's list: no steps, cues or mistakes (those are the detail pages). */
const INDEX: IndexExercise[] = EXERCISE_CATALOG.map((e) => ({
  id: e.id,
  name: e.name,
  muscle: e.muscle,
  subgroup: e.subgroup ?? null,
  equipment: e.equipment,
  aliases: e.aliases ?? [],
}));

export default function ExercisesPage() {
  return (
    <main className="bg-black text-white">
      <section className="px-6 pt-20 pb-12 sm:pt-28">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Exercise library
          </h1>
          <p className="mt-6 text-lg text-zinc-400">
            How to do every exercise in Repflow, with the same steps, cues and
            common mistakes you see in the app.
          </p>
          <p className="mt-4 text-sm font-bold uppercase tracking-widest text-brand">
            All {COUNT} exercises in Repflow
          </p>
        </div>
      </section>

      <section className="border-t border-zinc-900 px-6 pt-12 pb-20">
        <div className="mx-auto max-w-6xl">
          <ExerciseIndex exercises={INDEX} />
        </div>
      </section>
    </main>
  );
}
