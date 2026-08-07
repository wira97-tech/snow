"use client";

import { CaretRight } from "@phosphor-icons/react/dist/ssr";
import { CHAPTER_COPY, CHAPTERS, type Chapter } from "@/lib/content";
import { Z } from "@/lib/layers";

/**
 * The audience.
 *
 * The caption is anchored opposite the key light. The six of the court stand
 * shoulder to shoulder across the full width of the artwork, so a fixed caption
 * column would sit on top of whoever is being introduced for half the audience.
 * It swaps sides at the midpoint, during the frames where the old caption has
 * already gone and the new one has not arrived, so the swap is never seen.
 *
 * The controls live along the bottom edge, clear of both caption positions.
 */
export function ChapterScene({
  chapter,
  onAdvance,
  onSkip,
  busy,
}: {
  chapter: Chapter;
  onAdvance: () => void;
  onSkip: () => void;
  busy: boolean;
}) {
  const isLast = chapter.id === CHAPTERS.length;
  const right = chapter.framing.flip === 1;

  return (
    <section className="layer" style={{ zIndex: Z.scene }}>
      <div
        className={`absolute top-292 w-760 ${right ? "right-150 text-right" : "left-150"}`}
        style={{
          opacity: "var(--chapter-opacity)",
          transform: "translate3d(0, calc(var(--chapter-rise) * 0.01rem), 0)",
        }}
      >
        <div
          className={`flex items-baseline gap-20 ${right ? "flex-row-reverse" : ""}`}
        >
          <span className="font-mono text-sub tabular-nums text-ivory/85">
            {String(chapter.id).padStart(2, "0")}
          </span>
          <span className="h-px w-90 translate-y-[-0.28em] bg-accent/60" aria-hidden />
          <span className="label text-accent">{chapter.role}</span>
        </div>

        <h2 className="display-ital mt-14 text-display text-paper">{chapter.name}</h2>

        <p
          className={`mt-22 max-w-640 text-body leading-relaxed text-paper-dim ${
            right ? "ml-auto" : ""
          }`}
        >
          {chapter.line}
        </p>
      </div>

      {/* Controls. Bottom edge, so they clear the caption in either position. */}
      <button
        type="button"
        onClick={onAdvance}
        disabled={busy}
        aria-label={isLast ? CHAPTER_COPY.finish : CHAPTER_COPY.advance}
        className="bevel absolute bottom-124 right-150 grid size-112 place-items-center bg-ink-950/78 text-paper frost-edge transition-[background-color,transform] duration-200 hover:bg-accent hover:text-ink-950 active:translate-y-1 disabled:opacity-40"
        style={{ opacity: "var(--chapter-opacity)", pointerEvents: "auto" }}
      >
        <CaretRight size={40} weight="bold" />
        <span
          className="bevel absolute inset-0 border border-accent/35 motion-safe:animate-[pulse-ring_2.6s_ease-in-out_infinite]"
          aria-hidden
        />
      </button>

      {/* Chapter position. Six pips, one per member of the court. */}
      <div
        className="absolute inset-x-0 bottom-170 flex items-center justify-center gap-10"
        style={{ opacity: "var(--chapter-opacity)" }}
        aria-hidden
      >
        {CHAPTERS.map((c) => (
          <span
            key={c.id}
            className={`h-4 transition-all duration-500 ${
              c.id === chapter.id ? "w-44 bg-accent" : "w-16 bg-paper-faint/45"
            }`}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {CHAPTER_COPY.counter(chapter.id, CHAPTERS.length)}
      </p>

      <button
        type="button"
        onClick={onSkip}
        className="absolute bottom-166 left-150 text-caption text-paper-dim underline-offset-4 transition-colors hover:text-accent hover:underline"
        style={{ opacity: "var(--chapter-opacity)", pointerEvents: "auto" }}
      >
        {CHAPTER_COPY.skip}
      </button>
    </section>
  );
}
