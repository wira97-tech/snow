"use client";

import { Check } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/Button";
import { EVENT, INDEX_COPY, LOADING_COPY } from "@/lib/content";
import { Z } from "@/lib/layers";

/**
 * Preload.
 *
 * The bar tracks real bytes off the wire (lib/preload.ts). Everything around it
 * is choreographed by the `loading` clip, which is why the wordmark, the rule
 * and the bar chrome arrive on three separate beats instead of together.
 *
 * Layout is absolute at design coordinates, the same way the reference lays out
 * every one of its scenes. On a fixed stage that is not laziness, it is the
 * only way to hit a mark: `top-560` is 560px at 1920 x 1080 and stays there.
 */
export function LoadingScene({
  progress,
  complete,
  consent,
  onConsent,
  onEnter,
}: {
  progress: number;
  complete: boolean;
  consent: boolean;
  onConsent: () => void;
  onEnter: () => void;
}) {
  const pct = Math.round(progress * 100);

  return (
    <section
      className="layer"
      style={{ zIndex: Z.scene, opacity: "var(--load-opacity)" }}
      aria-live="polite"
      aria-busy={!complete}
    >
      {/* Wordmark */}
      <div
        className="absolute inset-x-0 top-286 flex flex-col items-center"
        style={{ opacity: "var(--load-mark)", transform: "scale(var(--load-mark-scale))" }}
      >
        <h1 className="display-ital text-hero text-paper drop-shadow-[0_0.05rem_0.3rem_rgba(3,12,24,0.9)]">
          {EVENT.wordmark.join(" ")}
        </h1>
        <p className="label -mt-10 text-accent">{EVENT.wordmarkTail}</p>
      </div>

      <div
        className="absolute inset-x-0 top-524 mx-auto h-px w-660 bg-gradient-to-r from-transparent via-accent/70 to-transparent"
        style={{ opacity: "var(--load-rule)" }}
        aria-hidden
      />

      {/* Progress. Retires at frame 54, exactly where the slogan arrives. */}
      <div
        className="absolute inset-x-0 top-580 mx-auto flex w-660 flex-col gap-14"
        style={{ opacity: "var(--load-bar)" }}
      >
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

      {/* Slogan beat */}
      <div
        className="pointer-events-none absolute inset-x-0 top-586 flex flex-col items-center gap-16 text-center"
        style={{ opacity: "var(--load-slogan)" }}
      >
        <p className="text-lead text-paper">{LOADING_COPY.slogan}</p>
        <p className="text-body text-paper-dim">{LOADING_COPY.detail}</p>
      </div>

      <div
        className="absolute inset-x-0 top-716 flex flex-col items-center gap-24"
        style={{ opacity: "var(--load-cta)", pointerEvents: complete ? "auto" : "none" }}
      >
        <Button onClick={onEnter} disabled={!complete}>
          {LOADING_COPY.enter}
        </Button>

        <label className="flex max-w-900 cursor-pointer items-center gap-12 text-caption text-paper-dim transition-colors hover:text-paper">
          <input
            type="checkbox"
            checked={consent}
            onChange={onConsent}
            autoComplete="off"
            className="sr-only"
          />
          {/* Styled from React state rather than from `peer-checked`. Chrome
              restores form control state across reloads, and a box that looks
              ticked while the app thinks it is not is worse than no styling. */}
          <span
            aria-hidden
            className={`bevel-sm grid size-26 shrink-0 place-items-center frost-edge transition-colors ${
              consent ? "bg-accent" : "bg-ink-950/70"
            }`}
          >
            <Check
              size={17}
              weight="bold"
              className={consent ? "text-ink-950" : "text-transparent"}
            />
          </span>
          {INDEX_COPY.consent}
        </label>
      </div>
    </section>
  );
}
