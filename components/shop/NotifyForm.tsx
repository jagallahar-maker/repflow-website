"use client";

import Link from "next/link";
import { useState } from "react";

type State = "idle" | "sending" | "done" | "error";

export default function NotifyForm() {
  const [email, setEmail] = useState("");
  // Honeypot. Real people never fill this in; bots fill every field.
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setMessage("");

    try {
      const res = await fetch("/api/shop-notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };

      if (res.ok && data.ok) {
        setState("done");
        return;
      }
      setState("error");
      setMessage(
        data.error === "invalid"
          ? "That address doesn't look right. Check it and try again."
          : data.error === "rate"
            ? "Too many tries from this connection. Give it an hour."
            : "Something went wrong on our end. Try again in a minute.",
      );
    } catch {
      setState("error");
      setMessage("Couldn't reach the server. Check your connection.");
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6">
        <p className="font-bold text-brand">You&apos;re on the list.</p>
        <p className="mt-2 text-zinc-400">
          We&apos;ll email you when the apparel launches and when new pieces
          drop. Nothing else.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-zinc-800 bg-zinc-950 p-6"
    >
      <label htmlFor="notify-email" className="block font-bold">
        Get notified when it drops
      </label>
      <p className="mt-2 text-sm text-zinc-400">
        We&apos;ll email you when the line launches and when new pieces
        drop, nothing else. We never sell your address.
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          id="notify-email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-full border border-zinc-800 bg-black px-5 py-3 text-white placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="shrink-0 rounded-full bg-brand px-6 py-3 font-bold text-black transition hover:opacity-90 disabled:opacity-60"
        >
          {state === "sending" ? "Sending" : "Notify me"}
        </button>
      </div>

      {/* Honeypot: hidden from people, not from bots. */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-auto">
        <label htmlFor="notify-website">Website</label>
        <input
          id="notify-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {state === "error" ? (
        <p className="mt-3 text-sm text-red-400">{message}</p>
      ) : null}

      <p className="mt-4 text-xs text-zinc-600">
        We store your address and the date, nothing else. To be removed, see
        our{" "}
        <Link href="/privacy#apparel" className="underline hover:text-zinc-400">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
