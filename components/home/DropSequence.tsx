"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DROP_PIECES, type DropPiece } from "@/lib/drop-products";

/**
 * Drop 01: one full-height panel per piece, snapping as you scroll.
 *
 * On the snapping, and why it is not what the brief asked for:
 *
 * The brief asked for scroll-snap-type: y mandatory on a scroll
 * container. A nested scroll container traps the page. Once the pointer
 * is inside it, the wheel and the touch drag belong to it, and on iOS
 * Safari getting back out of a mandatory nested snap container is
 * genuinely hard. The requirement that the user "must be able to keep
 * scrolling past the last panel" and that mechanism are in direct
 * conflict.
 *
 * So the snap points live on the page's own scroller instead, set to
 * proximity rather than mandatory. Only these panels carry
 * scroll-snap-align, so nothing else on the page snaps, and proximity
 * means a deliberate scroll always wins. You get the clean landing on
 * each piece without ever being held hostage by it.
 *
 * The property is set from here and torn down on unmount, so it belongs
 * to this page rather than to the whole site, and it is never set at all
 * when the person asked for reduced motion.
 */
export default function DropSequence() {
  const reduced = usePrefersReducedMotion();
  const panelsRef = useRef<HTMLDivElement | null>(null);

  const [current, setCurrent] = useState(0);
  /** Whether any part of the drop panels is on screen. Gates the dots. */
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const root = document.documentElement;
    const previous = root.style.scrollSnapType;
    root.style.scrollSnapType = "y proximity";
    return () => {
      root.style.scrollSnapType = previous;
    };
  }, [reduced]);

  // The dots are position: fixed, so without this they would float over
  // the hero and the footer as well.
  useEffect(() => {
    if (reduced) return;
    const el = panelsRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) setInView(e.isIntersecting);
      },
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <section aria-labelledby="drop-01" className="bg-black text-white">
      {/* Intro. Deliberately not a snap point: an extra stop before the
          first piece reads as the page catching on nothing. */}
      <div className="px-6 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 id="drop-01" className="text-4xl font-black tracking-tight sm:text-5xl">
            Drop 01
          </h2>
          <p className="mt-4 text-lg text-zinc-400">Two pieces. On the shop soon.</p>
        </div>
      </div>

      <div ref={panelsRef} className="relative">
        {DROP_PIECES.map((piece, i) => (
          <Panel
            key={piece.id}
            piece={piece}
            index={i}
            total={DROP_PIECES.length}
            reduced={reduced}
            onEnter={setCurrent}
          />
        ))}
      </div>

      {/* Which piece you are on. Hidden from assistive tech: the panels
          themselves are the content, this is a hint for the eye that
          there is more below. */}
      {!reduced && inView && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-2 sm:right-6 md:flex"
        >
          {DROP_PIECES.map((p, i) => (
            <span
              key={p.id}
              className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                i === current ? "bg-[#9EFD06]" : "bg-zinc-700"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * How far a panel must scroll past its landing point, as a share of the
 * screen height, before the back view takes over. A landed panel sits at
 * top: 0, so anything above zero means a landed panel always shows the
 * front, which is the piece's identity. On a 390 wide phone this works
 * out at about 127px of scroll, with most of the image still on screen.
 *
 * Note that the page's proximity snap reaches further than this: a stop
 * within roughly 280px of the landing spot gets pulled back to it. So on
 * a phone the scroll crossfade is something you see mid drag, and
 * tapping is how you hold the back view. Raising this number past the
 * snap distance would make the flip stick, but only once most of the
 * garment has left the screen, which is worse.
 */
const BACK_AFTER = 0.15;

function Panel({
  piece,
  index,
  total,
  reduced,
  onEnter,
}: {
  piece: DropPiece;
  index: number;
  total: number;
  reduced: boolean;
  onEnter: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(reduced);
  /** True once the panel has scrolled BACK_AFTER past where it lands. */
  const [scrollBack, setScrollBack] = useState(false);
  /** A tap wins over the scroll crossfade until the image leaves. */
  const [tapped, setTapped] = useState<boolean | null>(null);

  // Fade the panel in once, the first time it is properly on screen.
  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          setShown(true);
          onEnter(index);
        }
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [index, onEnter, reduced]);

  // The crossfade is measured from how far the panel has scrolled past
  // where it lands, as a share of the screen height.
  //
  // Two earlier versions of this got it wrong in opposite directions.
  // Going by a share of the panel's own height meant that on a phone,
  // where the image is stacked at the top rather than beside the text,
  // the image had already left the screen before the back appeared.
  // Going by the image's center against the middle of the screen fixed
  // that but left most panels resting on the back, because on phones
  // and tablets the image sits in the top half of a landed panel.
  //
  // This measures the one thing that means the same in both layouts:
  // deliberate scroll past the landing point.
  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      setScrollBack(r.top < -vh * BACK_AFTER);
      // Drop a tap override once the panel is well clear of the screen,
      // so the next pass down starts from the front again.
      if (r.bottom < 0 || r.top > vh) setTapped(null);
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reduced]);

  const showBack = reduced ? false : (tapped ?? scrollBack);

  const step = (n: number) => (reduced ? undefined : { transitionDelay: `${n * 80}ms` });

  // The stagger comes from step(); this is just the shared transition.
  const rise = reduced
    ? ""
    : `transition-all duration-700 ease-out ${
        shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`;

  return (
    <div className="flex min-h-[100svh] items-center px-6 py-12 sm:py-16 [scroll-snap-align:start]" ref={ref}>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Image */}
        <button
          type="button"
          onClick={() => setTapped((v) => (v == null ? !scrollBack : !v))}
          aria-label={`${piece.name}, show ${showBack ? "front" : "back"}`}
          className={`relative mx-auto block h-[40svh] w-full max-w-md sm:h-[52svh] lg:h-[62svh] lg:max-w-none ${
            reduced
              ? ""
              : `transition-all duration-700 ease-out ${
                  shown ? "scale-100 opacity-100" : "scale-[0.92] opacity-0"
                }`
          }`}
        >
          <Image
            src={piece.front}
            alt={piece.name}
            fill
            sizes="(min-width: 1024px) 45vw, 90vw"
            className={`object-contain transition-opacity duration-500 ${
              showBack ? "opacity-0" : "opacity-100"
            }`}
          />
          <Image
            src={piece.back}
            alt={piece.backAlt}
            fill
            sizes="(min-width: 1024px) 45vw, 90vw"
            className={`object-contain transition-opacity duration-500 ${
              showBack ? "opacity-100" : "opacity-0"
            }`}
          />
        </button>

        {/* Text */}
        <div className="text-center lg:text-left">
          <div className={rise} style={step(0)}>
            <span className="inline-block rounded-full bg-[#9EFD06] px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
              {piece.badge}
            </span>
          </div>

          <h3 className={`mt-5 text-3xl font-black tracking-tight sm:text-4xl ${rise}`} style={step(1)}>
            {piece.name}
          </h3>

          <p className={`mt-3 text-2xl font-bold text-zinc-300 ${rise}`} style={step(2)}>
            {piece.price}
          </p>

          <div className={`mt-8 ${rise}`} style={step(3)}>
            <a
              href={piece.href}
              className="inline-flex items-center justify-center rounded-full bg-[#9EFD06] px-8 py-4 font-bold text-black transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9EFD06]"
            >
              View on the shop
            </a>
          </div>

          <p className={`mt-6 text-sm text-zinc-600 ${rise}`} style={step(4)}>
            {index + 1} / {total}
          </p>

          {!reduced && (
            <p className={`mt-2 text-sm text-zinc-400 ${rise}`} style={step(4)}>
              Tap the image for the back
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** Live: someone can turn Reduce Motion on without reloading the page. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}
