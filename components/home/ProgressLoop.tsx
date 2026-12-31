"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/home/DropSequence";
import {
  LOOP_LINE_D,
  LOOP_STROKE_WIDTH,
  LOOP_TAIL_D,
  LOOP_VIEWBOX,
} from "@/lib/repflow-loop-paths";

/**
 * Progress isn't linear.
 *
 * The Loop mark draws itself as the section crosses the viewport: the
 * off-white line first, in and around the loop, then the lime tail
 * climbing out of it. Scrolling back up un-draws it, because the
 * progress is read from scroll position rather than played as an
 * animation.
 *
 * The SVG is inlined rather than loaded through an img tag because the
 * drawing is stroke-dasharray and stroke-dashoffset against each path's
 * getTotalLength(), and neither is reachable inside an image.
 *
 * On why the scroll position never becomes React state:
 *
 * The mark is 800 line segments stroked at width 61.4 with round joins.
 * Driving it through useState meant a render, two fresh style objects
 * and a repaint of all 800 segments on every scroll frame, and it
 * stuttered. The draw is cheap; the React round trip around it was not.
 * So the offsets are written straight to the two path nodes inside the
 * rAF callback, and React only handles the one thing that changes once,
 * which is whether the text has faded in.
 *
 * The paths also start life with a dash pattern far longer than either
 * of them, so the very first painted frame is undrawn rather than a
 * flash of the finished mark before the measurement lands.
 *
 * With Reduce Motion on, the mark is simply drawn and the text is simply
 * there.
 */

/** Share of the scroll the off-white line gets before the tail starts. */
const LINE_SHARE = 0.68;

/** Any value comfortably longer than either path, for the first paint. */
const UNDRAWN = 20000;

const LINES = [
  "Whether it's in the gym or in life, there will be times when setbacks happen or failure shows up.",
  "The beautiful thing is that it's normal.",
  "Those moments are where you learn.",
  "Keep moving forward until you flow into the next season.",
];

export default function ProgressLoop() {
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const lineRef = useRef<SVGPathElement | null>(null);
  const tailRef = useRef<SVGPathElement | null>(null);

  const lengthsRef = useRef<{ line: number; tail: number } | null>(null);
  // Last offsets written, so a frame that would change nothing does not
  // touch the DOM and invalidate the stroke for no reason.
  const writtenRef = useRef<{ line: number; tail: number }>({ line: -1, tail: -1 });

  const [shown, setShown] = useState(false);

  // Fade the text in the first time the section is on screen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    // Nothing to observe under Reduce Motion: the text classes take the
    // static branch, so `shown` is never read.
    if (reduced) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setShown(true);
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  // Measure the paths, then draw from scroll position. One effect, so
  // the first paint after measuring is already at the right offset.
  useEffect(() => {
    const section = sectionRef.current;
    const line = lineRef.current;
    const tail = tailRef.current;
    if (!section || !line || !tail) return;

    const lengths = lengthsRef.current ?? {
      line: line.getTotalLength(),
      tail: tail.getTotalLength(),
    };
    lengthsRef.current = lengths;
    line.style.strokeDasharray = `${lengths.line}`;
    tail.style.strokeDasharray = `${lengths.tail}`;

    const paint = (progress: number) => {
      const lineP = Math.min(1, progress / LINE_SHARE);
      const tailP = Math.max(0, (progress - LINE_SHARE) / (1 - LINE_SHARE));
      // Round to the pixel: sub-pixel changes cost a repaint and show
      // nothing.
      const lineOffset = Math.round(lengths.line * (1 - lineP));
      const tailOffset = Math.round(lengths.tail * (1 - tailP));
      const written = writtenRef.current;
      if (lineOffset !== written.line) {
        line.style.strokeDashoffset = `${lineOffset}`;
        written.line = lineOffset;
      }
      if (tailOffset !== written.tail) {
        tail.style.strokeDashoffset = `${tailOffset}`;
        written.tail = tailOffset;
      }
    };

    if (reduced) {
      paint(1);
      return;
    }

    let frame = 0;
    const measure = () => {
      frame = 0;
      const r = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when the section's top reaches the bottom of the viewport,
      // 1 once its top has risen to a quarter of the way up. That puts
      // the mark fully drawn while it is still comfortably in view,
      // rather than finishing as it leaves.
      const start = vh;
      const end = vh * 0.25;
      const p = (start - r.top) / Math.max(1, start - end);
      paint(Math.min(1, Math.max(0, p)));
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

  const fade = reduced
    ? ""
    : `transition-all duration-700 ease-out ${
        shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="progress-not-linear"
      className="flex min-h-[100svh] items-center bg-black px-6 py-20 text-white"
    >
      <div className="mx-auto max-w-3xl text-center">
        <svg
          viewBox={LOOP_VIEWBOX}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={LOOP_STROKE_WIDTH}
          role="img"
          aria-label="The Repflow loop"
          className="mx-auto h-auto w-[220px] sm:w-[260px] lg:w-[320px]"
        >
          <path
            ref={lineRef}
            d={LOOP_LINE_D}
            stroke="#F2F2F2"
            style={{ strokeDasharray: UNDRAWN, strokeDashoffset: UNDRAWN }}
          />
          <path
            ref={tailRef}
            d={LOOP_TAIL_D}
            stroke="#9EFD06"
            style={{ strokeDasharray: UNDRAWN, strokeDashoffset: UNDRAWN }}
          />
        </svg>

        <h2 id="progress-not-linear" className={`mt-14 text-4xl font-black tracking-tight sm:text-5xl ${fade}`}>
          Progress isn&apos;t linear.
        </h2>

        <div className="mt-8 space-y-4 text-lg leading-relaxed text-zinc-400 sm:text-xl">
          {LINES.map((line, i) => (
            <p
              key={i}
              className={fade}
              style={reduced ? undefined : { transitionDelay: `${120 + i * 110}ms` }}
            >
              {line}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
