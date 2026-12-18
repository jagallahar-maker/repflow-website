import type { Metadata } from "next";
import Link from "next/link";
import AppStoreButton from "@/components/AppStoreButton";
import RepflowMark from "@/components/brand/RepflowMark";
import DropSequence from "@/components/home/DropSequence";
import ProgressLoop from "@/components/home/ProgressLoop";

export const metadata: Metadata = {
  title: { absolute: "Repflow: the training app for everybody" },
  description:
    "Lifts, cardio, food and bodyweight in one app. Repflow suggests your next working weight, maps your outdoor runs, adapts your calories to the scale, and keeps every number in one place. On iPhone.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Repflow: the training app for everybody",
    description:
      "Lifts, cardio, food and bodyweight in one app. On iPhone.",
    url: "/",
  },
};

const FEATURES: { title: string; body: string }[] = [
  {
    title: "Strength logging that pays attention",
    body: "Log every set, and Repflow tells you what to put on the bar next time. It reads your rep ranges, your misses, the weights your gym actually has, and how long you have been away.",
  },
  {
    title: "Cardio, indoors and out",
    body: "GPS walks, runs, rides and hikes with pace-coloured routes and spoken mile splits. Treadmill, rower, bike, stair stepper. Walk-run intervals. A full golf scorecard.",
  },
  {
    title: "Food without the spreadsheet",
    body: "Scan a barcode or a nutrition label, log a meal, save the ones you repeat. Strategy watches your weight trend and moves your calories when the scale disagrees with the plan.",
  },
  {
    title: "Your body, measured properly",
    body: "Weight with a real trend line, measurements, body fat, and progress photos and videos you can hold side by side.",
  },
  {
    title: "Insights you can act on",
    body: "Estimated one-rep max for every lift, hard sets per muscle against a sensible weekly band, consistency, and a load score that knows what you trained yesterday.",
  },
  {
    title: "Apple Health, both directions",
    body: "Steps, heart rate, sleep and weigh-ins come in. Finished workouts go out, with their calories and distance.",
  },
];

export default function HomePage() {
  return (
    <main className="bg-black text-white">
      {/* Hero */}
      <section className="px-6 pt-20 pb-24 sm:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <RepflowMark className="mx-auto h-20 w-auto text-brand sm:h-24" />
          <h1 className="mt-10 text-4xl font-black leading-tight tracking-tight sm:text-6xl">
            The training app for everybody.
          </h1>
          <p className="mt-6 text-lg text-zinc-400 sm:text-xl">
            Lifts, cardio, food and bodyweight in one place, with an app that
            actually does something with the numbers you put in.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <AppStoreButton />
            <Link
              href="/coaches"
              className="inline-flex items-center justify-center rounded-full border border-zinc-800 px-8 py-4 font-bold text-white transition hover:border-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              I coach people
            </Link>
          </div>
          <p className="mt-5 text-sm text-zinc-500">iPhone. Dark by default.</p>
        </div>
      </section>

      <DropSequence />
      <ProgressLoop />

      {/* What it does */}
      <section className="border-t border-zinc-900 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            One app instead of four
          </h2>
          <p className="mt-4 max-w-2xl text-zinc-400">
            Most people end up with a lifting app, a running app, a food app and
            a notes file. Repflow is all of it, and the parts talk to each
            other.
          </p>
          <div className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <h3 className="text-lg font-bold text-brand">{f.title}</h3>
                <p className="mt-3 text-zinc-400">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Progression, the thing that makes it different */}
      <section className="border-t border-zinc-900 px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            It knows the difference between a hard set and a bad day
          </h2>
          <div className="mt-8 space-y-5 text-lg text-zinc-400">
            <p>
              Miss your reps twice at the same weight and Repflow backs the
              weight off instead of asking you to grind. Come back after five
              weeks away and it tells you to repeat, not to pick up where you
              left off. Hit the top of your range with reps in the tank and it
              moves you up by one step. The real step, on the weights your gym
              has, not a number that rounds to a plate you cannot find.
            </p>
            <p>
              One personal record per exercise per session, by the rule that
              matters: heaviest ever, then more reps at a weight you have done
              before, then estimated max. Your first session on a lift is a
              baseline, not a trophy.
            </p>
          </div>
        </div>
      </section>

      {/* Coaching + social */}
      <section className="border-t border-zinc-900 px-6 py-20">
        <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Train with a coach
            </h2>
            <p className="mt-4 text-zinc-400">
              Enter your coach&apos;s code and they can send you programs and
              routines, set your check-in day, and message you in the app. You
              decide what they see: workouts, body data, nutrition, photos,
              check-ins, switch by switch, and you can turn any of it off
              again.
            </p>
            <Link
              href="/coaches"
              className="mt-6 inline-flex items-center text-sm font-bold text-brand hover:underline"
            >
              For coaches →
            </Link>
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Or with everybody else
            </h2>
            <p className="mt-4 text-zinc-400">
              A feed for the workouts you want to share, friends, weekly
              leaderboards for workouts, volume, miles and steps, and
              Repflow-run challenges. Awards for the work, from your first rep
              to the ones that take a year.
            </p>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="border-t border-zinc-900 px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Built by one person
          </h2>
          <div className="mt-8 space-y-5 text-lg text-zinc-400">
            <p>
              I built Repflow for myself. I wanted one app for diet, cardio and
              lifting. Most do two of the three and leave you opening another
              for the rest. Some are all fluff, avatars and rewards for showing
              up. Others are just a log.
            </p>
            <p>
              I wanted the balance, and I wanted to know how I was actually
              performing week after week, set after set, rep after rep, without
              having to work it out myself. Then my friends started using it,
              and pushed me to put it in front of more than just them.
            </p>
          </div>
          <Link
            href="/about"
            className="mt-6 inline-flex items-center text-sm font-bold text-brand hover:underline"
          >
            The longer version &rarr;
          </Link>
        </div>
      </section>

      {/* Close */}
      <section className="border-t border-zinc-900 px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Start with one workout
          </h2>
          <p className="mt-4 text-zinc-400">
            Log it, and the app has something to work with.
          </p>
          <div className="mt-10">
            <AppStoreButton />
          </div>
        </div>
      </section>
    </main>
  );
}
