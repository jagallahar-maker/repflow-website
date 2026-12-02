import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "For coaches",
  description:
    "Coach on Repflow: a client roster, your own program and routine library, a client intake form with a shareable link and QR code, weekly check-ins, in-app messaging and AI-drafted summaries you review before sending.",
  alternates: { canonical: "/coaches" },
};

const FEATURES: { title: string; body: string }[] = [
  {
    title: "Your roster, in one place",
    body: "Every client's workouts, weight trend, measurements, nutrition and check-ins on one page, with charts that use the same maths the app shows them.",
  },
  {
    title: "A library you build once",
    body: "Write routines and programs on the web, assign them to a client, and they land in their app locked to your schedule. Change the library copy and every assigned copy updates.",
  },
  {
    title: "Intake that does the work",
    body: "A form at your own link, with a QR code for print. Goals, schedule, equipment, injuries and health screening come back structured, and the person gets a code that connects them to you straight away.",
  },
  {
    title: "Check-ins and messaging",
    body: "Pick each client's check-in day. They send weight, sleep, energy, stress, adherence, wins and struggles, with photos if they share them. You reply in the thread.",
  },
  {
    title: "Draft a weekly summary",
    body: "One button turns the week into a draft summary with three talking points. It only runs on clients who switched it on, it only sees what they share, and you edit every word before it sends.",
  },
  {
    title: "Consent you don't have to manage",
    body: "Clients control what you see, category by category, in their own settings. Every time you open a client page or a photo, it's written to a log they can read.",
  },
];

const STEPS: [string, string][] = [
  [
    "Make an account on this site",
    "Continue with Google, or create one with an email and password — on the sign-in screen, tap \"Create one\". You don't need the iPhone app to set any of this up.",
  ],
  [
    "Pick your handle",
    "A handle and a display name, and that's the whole form. Your handle becomes your intake form link, so pick the one you'd put on a flyer.",
  ],
  [
    "I approve it by hand",
    "I check every coach account myself. Until I do, you'll see Pending approval — no dashboard, and your code won't connect anyone. You get an email when it's done.",
  ],
  [
    "Get your code and your link",
    "Once you're approved: an invite code you can set yourself, and your intake form link with a QR code you can print.",
  ],
  [
    "Program from the portal",
    "Build routines and programs once, assign them, set check-in days, and keep the conversation in one thread.",
  ],
];

export default function CoachesPage() {
  return (
    <main className="bg-black text-white">
      <section className="px-6 pt-20 pb-20 sm:pt-28">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-widest text-brand">
            For coaches
          </p>
          <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Your clients train in the app. You work on the web.
          </h1>
          <p className="mt-6 text-lg text-zinc-400">
            Repflow is the app your clients already want on their phone, with a
            coach portal on the other side of it. No separate client app, no
            spreadsheet, no screenshots of someone&apos;s workout sent at
            midnight.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/become-coach"
              className="inline-flex items-center justify-center rounded-full bg-brand px-8 py-4 font-bold text-black transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              Request coach access
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex items-center justify-center rounded-full border border-zinc-800 px-8 py-4 font-bold text-white transition hover:border-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              Coach sign in
            </Link>
          </div>
          <p className="mt-5 text-sm text-zinc-500">
            New here? Requesting access starts by making an account — the sign-in
            screen has a &ldquo;Create one&rdquo; link under it.
          </p>
        </div>
      </section>

      <section className="border-t border-zinc-900 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <h2 className="text-lg font-bold text-brand">{f.title}</h2>
                <p className="mt-3 text-zinc-400">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-zinc-900 px-6 py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            How it starts
          </h2>
          <ol className="mt-10 space-y-8">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-5">
                <span className="shrink-0 text-2xl font-black text-zinc-700">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-zinc-400">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-zinc-900 px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Every coach account is approved by hand
          </h2>
          <p className="mt-4 text-zinc-400">
            Not a waiting list — just me reading each one. Your clients&apos;
            training and health data ends up on the other side of these
            accounts, so I&apos;d rather be slow about it.
          </p>
          <div className="mt-10">
            <Link
              href="/become-coach"
              className="inline-flex items-center justify-center rounded-full bg-brand px-8 py-4 font-bold text-black transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              Request coach access
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
