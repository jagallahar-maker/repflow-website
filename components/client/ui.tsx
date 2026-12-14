/**
 * Shared pieces for the client tabs. These were defined at the bottom of
 * the old single-file client page; every tab needs them, so they live here
 * now. Server components, no client JS.
 */

export const CARD = "rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5";
export const LIME = "text-[#9EFD06]";

export function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {note && <span className="text-xs text-zinc-500">{note}</span>}
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  warn,
}: {
  label: string;
  value: string;
  sub?: string;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border bg-black px-3 py-3 min-w-0 ${
        warn ? "border-amber-500/30" : "border-zinc-900"
      }`}
    >
      <div className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</div>
      <div className={`mt-1 text-lg sm:text-xl font-bold truncate ${warn ? "text-amber-300" : ""}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{sub}</div>}
    </div>
  );
}

export function NotSharedStat({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-800 bg-black px-3 py-3 min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-zinc-600">{label}</div>
      <div className="mt-1 text-sm text-zinc-600">Not shared by client</div>
    </div>
  );
}

export function NotSharedSection({ title, what }: { title: string; what: string }) {
  return (
    <section className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950 p-4 sm:p-5">
      <h2 className="text-lg font-semibold text-zinc-400">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Not shared by client. They can turn on {what} in the app under
        Account &rarr; Coach &rarr; What your coach can see.
      </p>
    </section>
  );
}
