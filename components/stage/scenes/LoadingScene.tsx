"use client";

import { Emblem } from "@/components/ui/Emblem";
import { EVENT, LOADING_COPY } from "@/lib/content";
import { Z } from "@/lib/layers";

/**
 * Preload, in two beats.
 *
 *   1  the crest, a rule, the bar, and one line under it
 *   2  the crest retires, the wordmark arrives, and the whole frame becomes the
 *      button
 *
 * The wordmark is deliberately absent from the first beat. A loading screen that
 * already shows you the title has nothing left to give you when it finishes.
 *
 * The second beat has no button because the reference has no button: the target
 * is the frame. That is also why the hint reads "click anywhere" rather than
 * naming a control that is not there.
 *
 * Layout is absolute at design coordinates, the same way the reference lays out
 * every scene. On a fixed stage that is not laziness, it is the only way to hit
 * a mark: `top-760` is 760px at 1920 x 1080 and stays there.
 */
export function LoadingScene({
  progress,
  complete,
  onContinue,
}: {
  progress: number;
  complete: boolean;
  onContinue: () => void;
}) {
  const pct = Math.round(progress * 100);

  return (
    <section
      className="layer load-root"
      style={{ zIndex: Z.scene }}
      aria-live="polite"
      aria-busy={!complete}
    >
      {/* Beat one */}
      <div className="load-crest absolute inset-x-0 top-240 flex justify-center">
        <Emblem className="size-380 text-accent/85 drop-shadow-[0_0_0.4rem_color-mix(in_oklab,var(--color-accent)_45%,transparent)]" />
      </div>

      <div
        className="load-rule absolute inset-x-0 top-700 mx-auto h-px w-760 bg-gradient-to-r from-transparent via-accent/60 to-transparent"
        aria-hidden
      />

      <div className="load-bar absolute inset-x-0 top-748 mx-auto flex w-760 flex-col gap-14">
        <div className="flex items-baseline justify-between">
          <span className="text-caption text-paper-dim">{LOADING_COPY.preparing}</span>
          <span className="font-mono text-caption tabular-nums text-accent">
            {String(pct).padStart(3, "0")}
          </span>
        </div>

        <div
          className="bevel-sm h-10 w-full bg-ink-800/80"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={LOADING_COPY.preparing}
        >
          <div
            className="h-full bg-gradient-to-r from-accent-deep to-accent transition-[width] duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <p className="load-tagline absolute inset-x-0 top-836 text-center text-body text-paper-dim">
        {LOADING_COPY.tagline}
      </p>

      {/* Beat two */}
      <div className="load-title absolute inset-x-0 top-330 flex flex-col items-center">
        <h1 className="display-ital text-hero text-paper drop-shadow-[0_0.05rem_0.3rem_rgba(3,12,24,0.9)]">
          {EVENT.wordmark.join(" ")}
        </h1>
        <p className="label -mt-10 text-accent">{EVENT.wordmarkTail}</p>
      </div>

      {/* The frame is the control. A button here would be a smaller target and
          a worse one: there is exactly one thing to do on this screen. */}
      <button
        type="button"
        onClick={onContinue}
        disabled={!complete}
        className="load-continue absolute inset-0 grid cursor-pointer place-items-end pb-190 text-center"
        style={{ pointerEvents: complete ? "auto" : "none" }}
      >
        <span className="w-full text-lead text-paper motion-safe:animate-[breathe_3.2s_ease-in-out_infinite]">
          {LOADING_COPY.continue}
        </span>
      </button>
    </section>
  );
}
