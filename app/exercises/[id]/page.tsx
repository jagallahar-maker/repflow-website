import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AppStoreButton from "@/components/AppStoreButton";
import { EXERCISE_CATALOG, type CatalogExercise } from "@/lib/exercise-catalog";
import { appLabel, groupAnchor, trackingLabel } from "@/lib/exercise-labels";

/*
 * One exercise from lib/exercise-catalog.ts, at /exercises/{the app's id}.
 *
 * Every step, cue, mistake, muscle, piece of equipment and alias on this
 * page comes from the catalog, word for word, so it matches the app's info
 * sheet (HOW TO, CUES, COMMON MISTAKES). Nothing is written per exercise
 * here: a section the catalog has nothing for is left out.
 */

export const dynamicParams = false;

const BY_ID = new Map(EXERCISE_CATALOG.map((e) => [e.id, e]));

export async function generateStaticParams() {
  return EXERCISE_CATALOG.map((e) => ({ id: e.id }));
}

/** "Legs · Hamstrings", like the app's PRIMARY MUSCLE chip. */
function primaryMuscle(e: CatalogExercise): string {
  return e.subgroup ? `${appLabel(e.muscle)} · ${appLabel(e.subgroup)}` : appLabel(e.muscle);
}

/** The equipment label, or null for "other" (it says nothing useful). */
function equipmentFor(e: CatalogExercise): string | null {
  return e.equipment === "other" ? null : appLabel(e.equipment);
}

/** "a", "a and b", "a, b and c". */
function listed(items: string[]): string {
  return items.length < 2
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** About the length Google shows in results. */
const META_MAX = 155;
/** Shorter than this isn't a useful description. */
const META_MIN = 50;

/**
 * The meta description: the catalog's steps from the first one on, cut on
 * a word boundary at about 155 characters (… when cut mid-step). Starting
 * at step 1 but running on into the next steps keeps every description
 * different: 24 exercises share a first step ("Stand tall with a dumbbell
 * in each hand at your sides." starts 4). No steps, or too little text:
 * the fields template ([summary]).
 */
function metaDescription(e: CatalogExercise): string {
  const text = (e.instructions ?? []).join(" ").replace(/\s+/g, " ").trim();
  if (text.length < META_MIN) return summary(e);
  if (text.length <= META_MAX) return text;
  const cut = text.slice(0, META_MAX);
  const space = cut.lastIndexOf(" ");
  const kept = (space > 0 ? cut.slice(0, space) : cut).replace(/[\s,;:–—-]+$/, "");
  return /[.!?]$/.test(kept) ? kept : `${kept}…`;
}

/** What the page covers, built from the catalog's fields only. */
function summary(e: CatalogExercise): string {
  const covers = [
    e.instructions?.length ? "step-by-step instructions" : null,
    e.cues?.length ? "cues" : null,
    e.mistakes?.length ? "common mistakes" : null,
  ].filter((s): s is string => s !== null);
  const equipment = equipmentFor(e);
  return [
    covers.length ? `${e.name}: ${listed(covers)}.` : `${e.name} in the Repflow exercise library.`,
    `Primary muscle: ${primaryMuscle(e)}.`,
    equipment ? `Equipment: ${equipment}.` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const e = BY_ID.get(id);
  if (!e) return {};
  return {
    title: e.name,
    description: metaDescription(e),
    alternates: { canonical: `/exercises/${id}` },
  };
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-widest text-zinc-500">{label}</dt>
      <dd className="mt-1 text-white">{value}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default async function ExercisePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const e = BY_ID.get(id);
  if (!e) notFound();

  const steps = e.instructions ?? [];
  const cues = e.cues ?? [];
  const mistakes = e.mistakes ?? [];
  const aliases = e.aliases ?? [];
  const secondary = e.secondary ?? [];
  const equipment = equipmentFor(e);

  // schema.org HowTo, only when there are steps; nothing we don't have
  // real data for (no ratings, reviews, times or supplies).
  const jsonLd =
    steps.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: e.name,
          // The summary, not the steps again (they follow as HowToStep).
          description: summary(e),
          step: steps.map((text, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            text,
          })),
        }
      : null;

  return (
    <main className="bg-black text-white">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <article className="px-6 pt-12 pb-16 sm:pt-16">
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className="text-sm text-zinc-500">
            <Link href="/exercises" className="transition hover:text-brand">
              Exercise library
            </Link>
            <span aria-hidden="true"> / </span>
            <Link href={`/exercises#${groupAnchor(e.muscle)}`} className="transition hover:text-brand">
              {appLabel(e.muscle)}
            </Link>
          </nav>

          <h1 className="mt-6 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            {e.name}
          </h1>

          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-5">
            <Fact label="Primary muscle" value={primaryMuscle(e)} />
            {secondary.length > 0 && (
              <Fact label="Secondary muscles" value={secondary.map(appLabel).join(", ")} />
            )}
            {equipment && <Fact label="Equipment" value={equipment} />}
            <Fact label="Tracked in" value={trackingLabel(e.tracking, e.perSide)} />
          </dl>

          {steps.length > 0 && (
            <Section title="How to do it">
              <ol className="mt-5 list-decimal space-y-3 pl-6 text-lg text-zinc-300 marker:font-bold marker:text-brand">
                {steps.map((s, i) => (
                  <li key={i} className="pl-1">
                    {s}
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {cues.length > 0 && (
            <Section title="Cues">
              <ul className="mt-5 list-disc space-y-2 pl-6 text-zinc-300 marker:text-zinc-600">
                {cues.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </Section>
          )}

          {mistakes.length > 0 && (
            <Section title="Common mistakes">
              <ul className="mt-5 list-disc space-y-2 pl-6 text-zinc-300 marker:text-zinc-600">
                {mistakes.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </Section>
          )}

          {aliases.length > 0 && (
            <Section title="Also known as">
              <ul className="mt-5 flex flex-wrap gap-2">
                {aliases.map((a) => (
                  <li key={a} className="rounded-full border border-zinc-800 px-3 py-1 text-sm text-zinc-300">
                    {a}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </article>

      <section className="border-t border-zinc-900 px-6 py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight">Track {e.name} in Repflow</h2>
          <p className="mt-3 text-zinc-400">
            Repflow logs every set, keeps your history and charts your progress,
            on iPhone.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <AppStoreButton />
            <Link
              href="/exercises"
              className="inline-flex items-center justify-center rounded-full border border-zinc-800 px-8 py-4 font-bold text-white transition hover:border-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              All exercises
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
