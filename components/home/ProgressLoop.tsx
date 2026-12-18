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
 * Progress is not linear.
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
 * With Reduce Motion on, the mark is simply drawn and the text is simply
 * there.
 */

/** Share of the scroll the off-white line gets before the tail starts. */
const LINE_SHARE = 0.68;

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

  const [lengths, setLengths] = useState<{ line: number; tail: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const [shown, setShown] = useState(false);

  // Path lengths, once the paths are in the document.
  useEffect(() => {
    if (!lineRef.current || !tailRef.current) return;
    setLengths({
      line: lineRef.current.getTotalLength(),
      tail: tailRef.current.getTotalLength(),
    });
  }, []);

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

  // Draw progress, from scroll position, on a frame.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    // Under Reduce Motion `drawn` is true, so dash() returns undefined
    // and the mark is simply drawn. `progress` is never read.
    if (reduced) return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when the section's top reaches the bottom of the viewport,
      // 1 once its top has risen to a quarter of the way up. That puts
      // the mark fully drawn while it is still comfortably in view,
      // rather than finishing as it leaves.
      const start = vh;
      const end = vh * 0.25;
      const p = (start - r.top) / Math.max(1, start - end);
      setProgress(Math.min(1, Math.max(0, p)));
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

  // Before the lengths are measured, leave the paths alone: a dasharray
  // of 0 would flash the whole mark on the first frame.
  const drawn = lengths == null || reduced;
  const lineP = Math.min(1, progress / LINE_SHARE);
  const tailP = Math.max(0, (progress - LINE_SHARE) / (1 - LINE_SHARE));

  const dash = (len: number, p: number) =>
    drawn ? undefined : { strokeDasharray: len, strokeDashoffset: len * (1 - p) };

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
          <path ref={lineRef} d={LOOP_LINE_D} stroke="#F2F2F2" style={dash(lengths?.line ?? 0, lineP)} />
          <path ref={tailRef} d={LOOP_TAIL_D} stroke="#9EFD06" style={dash(lengths?.tail ?? 0, tailP)} />
        </svg>

        <h2
          id="progress-not-linear"
          className={`mt-14 text-4xl font-black tracking-tight sm:text-5xl ${
            reduced
              ? ""
              : `transition-all duration-700 ease-out ${
                  shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                }`
          }`}
        >
          Progress is not linear.
        </h2>

        <div className="mt-8 space-y-4 text-lg leading-relaxed text-zinc-400 sm:text-xl">
          {LINES.map((line, i) => (
            <p
              key={i}
              className={
                reduced
                  ? ""
                  : `transition-all duration-700 ease-out ${
                      shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                    }`
              }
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
