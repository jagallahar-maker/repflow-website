import type { Metadata } from "next";
import AppStoreButton from "@/components/AppStoreButton";

export const metadata: Metadata = {
  title: "About",
  description:
    "Repflow was built by one person who wanted a single app for lifting, cardio and food — one that fits around a full schedule, and shows how you're actually performing week after week.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="bg-black text-white">
      <section className="px-6 pt-20 pb-20 sm:pt-28">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Why Repflow exists
          </h1>

          <div className="mt-10 space-y-6 text-lg leading-relaxed text-zinc-300">
            <p>
              My name is Justin. I&apos;m a father of two boys — I coach their
              football teams — and I built Repflow for myself.
            </p>
            <p>
              I wanted one app that tracked everything: diet, cardio, weight
              training. I tried a few. Most did two of the three well and left
              me opening something else for the rest. I didn&apos;t love any of
              them.
            </p>
            <p>
              Some had too much fluff. Avatars, rewards for showing up. Others
              didn&apos;t have enough — a log, and that&apos;s it. I wanted the
              balance: hard work, an interface that stays out of the way, and
              everything in one place.
            </p>
            <p>
              I also have a busy schedule, and I wanted an app that understood
              that. Not one built for someone with two spare hours a day.
            </p>
            <p>
              Mostly I wanted to know how I was actually performing. Week after
              week. Set after set, rep after rep. And I wanted to see it
              without having to work it out myself.
            </p>
            <p>
              Then my friends started using it to track their own training, and
              they were the ones who pushed me to put it in front of more than
              just them. That&apos;s when I started looking at it as something
              bigger than my own log. I want to get into personal training and
              coaching as well, so while I was at it I built that side too —
              the part a coach uses to program for someone and keep up with
              them.
            </p>
            <p>
              I&apos;m a veteran and a registered nurse. Repflow is built by one
              person, around work and two boys. When something in it annoys me,
              it gets fixed that week.
            </p>
          </div>

          <div className="mt-14 border-t border-zinc-900 pt-10">
            <AppStoreButton />
          </div>
        </div>
      </section>
    </main>
  );
}
