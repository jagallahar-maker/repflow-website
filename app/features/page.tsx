import type { Metadata } from "next";
import Link from "next/link";
import AppStoreButton from "@/components/AppStoreButton";

export const metadata: Metadata = {
  title: "Features",
  description:
    "What Repflow does: strength logging with real progression, GPS and indoor cardio, barcode food logging with adaptive calories, body tracking, insights, Apple Health, coaching and challenges. On iPhone.",
  alternates: { canonical: "/features" },
};

type Section = {
  id: string;
  kicker: string;
  title: string;
  lead: string;
  points: [string, string][];
};

const SECTIONS: Section[] = [
  {
    id: "strength",
    kicker: "Strength",
    title: "A logger that keeps up with you",
    lead: "Open a routine, work through it, and leave with the next session already decided.",
    points: [
      [
        "Next weight, worked out properly",
        "The suggestion lands on a weight you can actually load. A 32.5 lb dumbbell means 2.5 lb steps exist, so you get 37.5, not 40. One step at a time, never two.",
      ],
      [
        "It handles the bad weeks",
        "Two misses at the same weight and it backs off ten percent. Three weeks away and it tells you to repeat. Six weeks and it drops you about seven percent so you have somewhere to climb from.",
      ],
      [
        "Rest and hold timers that survive the lock screen",
        "The rest timer keeps counting whichever screen you're on, freezes when you pause, and comes back after a relaunch. Holds count down with a cue at ten seconds and a switch-sides prompt where it applies.",
      ],
      [
        "Plate calculator, swaps and reorder",
        "What to load per side. A swap sheet that ranks real alternatives by what the machine is free and what your shoulder can take. Long-press to drag an exercise anywhere in the session.",
      ],
      [
        "Programs, or just today",
        "Run one of the built-in programs, build your own, or start empty and log what you feel like. Weekly schedules, alternating A/B days, deload weeks.",
      ],
      [
        "Live Activity",
        "The workout clock on your lock screen and in the Dynamic Island, ticking while the phone is in your pocket.",
      ],
    ],
  },
  {
    id: "cardio",
    kicker: "Cardio",
    title: "Outside, inside, and the odd one",
    lead: "Every kind of session that isn't a barbell, with the numbers computed the same way everywhere.",
    points: [
      [
        "GPS walks, runs, rides and hikes",
        "A route coloured by pace, splits per mile, elevation, and spoken cues that read out your mile split and average pace while the phone is locked.",
      ],
      [
        "Pausing that actually pauses",
        "Walk 200 metres on a pause and nothing moves: no distance, no clock, no route line. Resume and it picks up where you stood.",
      ],
      [
        "Indoor machines",
        "Treadmill, rower, bike, elliptical, stair stepper, HIIT and more, with live calories from your logged weight rather than a generic table.",
      ],
      [
        "Walk-run intervals",
        "Build a plan, get coached through the segments, indoors or out.",
      ],
      [
        "Golf",
        "A hole-by-hole scorecard with par, putts, fairways, greens in regulation and penalties; stats by course; and an estimated handicap after three full rounds.",
      ],
      [
        "Nothing gets lost",
        "If the app closes mid-session, whether a crash, a dead battery or iOS reclaiming memory, the next launch offers the session back with its route and time intact.",
      ],
    ],
  },
  {
    id: "nutrition",
    kicker: "Nutrition",
    title: "Logging food, then doing something with it",
    lead: "A food log is only useful if something reacts to it.",
    points: [
      [
        "Scan it",
        "Barcodes and nutrition labels with the camera. A food database behind it for everything else, plus quick add for the things that aren't in any database.",
      ],
      [
        "Save what you repeat",
        "Most people eat the same ten meals. Save them once and log them in a tap.",
      ],
      [
        "Strategy adapts your calories",
        "It learns your real maintenance from what you ate against what the scale did, then moves your target when the two disagree. Weekly check-ins, and the target only changes when you apply it.",
      ],
      [
        "Rates that aren't stupid",
        "Loss capped at one percent of bodyweight a week, gain at three quarters of a pound, a hard calorie floor, and no cuts for under-eighteens.",
      ],
      [
        "Water and macros",
        "Protein, carbs, fat and fibre against targets that follow your program, plus water logging if you want it.",
      ],
    ],
  },
  {
    id: "body",
    kicker: "Body",
    title: "The slow-moving numbers",
    lead: "Bodyweight bounces three pounds a day. Repflow shows the trend underneath it.",
    points: [
      [
        "Weight with a real trend line",
        "A least-squares trend over your recent weigh-ins, a seven-day average, and a projected goal date that updates as you go.",
      ],
      [
        "Measurements and body fat",
        "Tape measurements in inches, body fat typed in or estimated with the US Navy method, with lean and fat mass from the trend weight.",
      ],
      [
        "Progress photos and videos",
        "Private unless you share them, croppable, and viewable side by side so you can see six months at once.",
      ],
      [
        "Goals",
        "Weight, body fat, a measurement, a lift, or workouts per week, each with pace against the deadline.",
      ],
    ],
  },
  {
    id: "insights",
    kicker: "Insights",
    title: "Six views, one set of numbers",
    lead: "Overview, Strength, Volume and Muscles, Consistency, Cardio, Body.",
    points: [
      [
        "Per-lift strength over time",
        "Estimated one-rep max for every lift you've trained, by one formula used everywhere in the app, with a timeline of new bests.",
      ],
      [
        "Hard sets per muscle",
        "Your weekly sets per muscle group against a sensible band, so you can see what you're quietly neglecting.",
      ],
      [
        "A body map that knows what's sore",
        "Load and recovery per muscle group from what you actually trained and when.",
      ],
      [
        "Plateaus and takeaways",
        "Written takeaways that only speak when there's enough data behind them, each linking to the view it came from.",
      ],
    ],
  },
  {
    id: "coaching",
    kicker: "Coaching",
    title: "Bring your coach, or don't",
    lead: "Optional, off by default, and yours to switch off again.",
    points: [
      [
        "Connect with a code",
        "Your coach gives you a code. Programs and routines they assign land in your app on their schedule.",
      ],
      [
        "You choose what they see",
        "Workouts, body data, nutrition, photos, videos and check-ins are separate switches. Every time they open your page or a photo, it's written to a log you can read.",
      ],
      [
        "Check-ins",
        "Weight, sleep, energy, stress, adherence, wins and struggles on your due day, with a thread for the conversation.",
      ],
    ],
  },
  {
    id: "social",
    kicker: "Social",
    title: "Other people, if you want them",
    lead: "None of it is on by default and your profile can stay private.",
    points: [
      [
        "A feed and friends",
        "Share a workout with its full set list, or a run with its route. Comments, likes, reposts.",
      ],
      [
        "Weekly leaderboards",
        "Workouts, volume, miles, steps, minutes and calories, among friends or everybody. Server-computed, with implausible numbers flagged and excluded.",
      ],
      [
        "Challenges",
        "Repflow-run challenges with their own boards and an award for finishing them.",
      ],
      [
        "Awards",
        "Thirty-plus categories across four tiers, from your first rep to the ones that take a year. Computed from your history, so they never go backwards.",
      ],
    ],
  },
  {
    id: "platform",
    kicker: "The rest",
    title: "Things you'll notice on day three",
    lead: "",
    points: [
      [
        "Apple Health, both ways",
        "Steps, heart rate, sleep and weigh-ins come in. Finished workouts go out with their calories and distance.",
      ],
      [
        "Ask Repflow",
        "An assistant that can see your training and answer questions about it, and build a workout or a full program from a description. Off until you agree to it, and it never sees your name, photos, posts or Apple Health data.",
      ],
      [
        "Works on the subway",
        "Your history, insights and dashboard load with no signal, and a workout logged offline uploads when you're back.",
      ],
      [
        "Two themes",
        "Dark with lime, or Sand, an off-white light theme. Camera, map and photo screens stay dark either way.",
      ],
      [
        "Large text",
        "Everything laid out for Dynamic Type up to the largest setting, including the logger keypad and the rest timer.",
      ],
      [
        "Your data is yours",
        "Download everything as JSON, erase your training data without deleting your account, or delete the account outright from inside the app.",
      ],
    ],
  },
];

export default function FeaturesPage() {
  return (
    <main className="bg-black text-white">
      <section className="px-6 pt-20 pb-16 sm:pt-28">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Everything Repflow does
          </h1>
          <p className="mt-6 text-lg text-zinc-400">
            Written out properly, because &ldquo;track your workouts&rdquo;
            tells you nothing about whether an app is any good.
          </p>
          <nav className="mt-10 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="text-zinc-400 transition hover:text-brand"
              >
                {s.kicker}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {SECTIONS.map((s) => (
        <section
          key={s.id}
          id={s.id}
          className="scroll-mt-20 border-t border-zinc-900 px-6 py-16"
        >
          <div className="mx-auto max-w-6xl">
            <p className="text-sm font-bold uppercase tracking-widest text-brand">
              {s.kicker}
            </p>
            <h2 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              {s.title}
            </h2>
            {s.lead ? (
              <p className="mt-4 max-w-2xl text-lg text-zinc-400">{s.lead}</p>
            ) : null}

            {/* SCREENSHOTS: when you have them, a 2-3 up row of phone shots
                goes here, above the points. Keep them to this section's
                feature so the page stays scannable. */}

            <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {s.points.map(([title, body]) => (
                <div key={title}>
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-2 text-zinc-400">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="border-t border-zinc-900 px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Easier to try than to read about
          </h2>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <AppStoreButton />
            <Link
              href="/coaches"
              className="inline-flex items-center justify-center rounded-full border border-zinc-800 px-8 py-4 font-bold text-white transition hover:border-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              I coach people
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
