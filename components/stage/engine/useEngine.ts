"use client";

import { gsap } from "gsap";
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { CLOSING, CUT, INDEX, LOADING, buildChapterClip, type Framing } from "./clips";
import { buildTimeline, playRange, seekFrame } from "./player";
import { audio } from "./audio";
import type { Clip, CueName, Range } from "./types";

export type ClipName = "loading" | "index" | "cut" | "closing";

const CLIPS: Record<ClipName, Clip> = {
  loading: LOADING,
  index: INDEX,
  cut: CUT,
  closing: CLOSING,
};

export type Engine = {
  play: (clip: ClipName, range: Range) => Promise<void>;
  playChapter: (from: Framing, to: Framing, mode?: "enter" | "move") => Promise<void>;
  /** Apply values immediately. `[selector, prop, value]` triples. */
  set: (entries: [selector: string, prop: string, value: string | number][]) => void;
  /** Park a clip on an exact frame. Debug and jump targets. */
  seek: (clip: ClipName, frame: number) => void;
};

/**
 * Owns every timeline on the page.
 *
 * Timelines are built per play, not once at mount. Tracks target elements by
 * selector, and scenes mount and unmount, so a timeline captured at mount would
 * be holding detached nodes by the time it was used. Building is cheap; holding
 * stale references is not.
 *
 * Under `prefers-reduced-motion` nothing is scrubbed: every call parks on its
 * end frame, so the page reaches every correct visual state without spending
 * four seconds getting there.
 */
export function useEngine(
  rootRef: React.RefObject<HTMLElement | null>,
  reduced: boolean,
): Engine {
  /* Read inside the play callbacks rather than closed over, so a change to the
     media query does not churn the engine identity and replay a clip. */
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  const onCue = useCallback((cue: CueName) => audio.play(cue), []);

  /* The scrub that is currently in flight.
   *
   * Timelines are built per play, which means starting a new one does *not*
   * stop the previous one: they are different objects, and `killTweensOf` on
   * the new one leaves the old scrub running. Two clips then write the same
   * properties on the same elements at the same time and the last writer of
   * each frame wins, which looks exactly like stutter.
   *
   * It is not a hypothetical. The loading bar's fade-out and its own fade-in
   * ran concurrently for half a second, and the bar stayed on screen sitting on
   * top of the slogan that was supposed to replace it. */
  const active = useRef<gsap.core.Timeline | null>(null);

  const run = useCallback(
    async (clip: Clip, range: Range) => {
      const root = rootRef.current;
      if (!root) return;

      if (active.current) {
        gsap.killTweensOf(active.current);
        active.current.kill();
        active.current = null;
      }

      const tl = buildTimeline(clip, root, onCue);
      active.current = tl;
      try {
        await playRange(tl, range, { instant: reducedRef.current });
      } finally {
        tl.kill();
        if (active.current === tl) active.current = null;
      }
    },
    [rootRef, onCue],
  );

  const play = useCallback<Engine["play"]>(
    (clip, range) => run(CLIPS[clip], range),
    [run],
  );

  const playChapter = useCallback<Engine["playChapter"]>(
    (from, to, mode = "move") => run(buildChapterClip(from, to, mode), [0, 100]),
    [run],
  );

  const set = useCallback<Engine["set"]>(
    (entries) => {
      const root = rootRef.current;
      if (!root) return;
      for (const [selector, prop, value] of entries) {
        const els =
          selector === "root" ? [root] : Array.from(root.querySelectorAll(selector));
        if (els.length) gsap.set(els, { [prop]: value });
      }
    },
    [rootRef],
  );

  const seek = useCallback<Engine["seek"]>(
    (clip, frame) => {
      const root = rootRef.current;
      if (!root) return;
      const tl = buildTimeline(CLIPS[clip], root);
      seekFrame(tl, frame);
      tl.kill();
    },
    [rootRef],
  );

  /* Stable identity. Without this the object is new on every render, and any
     effect that depends on the engine replays its clip on every state change
     the page produces. */
  return useMemo(() => ({ play, playChapter, set, seek }), [play, playChapter, set, seek]);
}

/* `prefers-reduced-motion`, live.

   A media query is an external store, so it is read with the API meant for
   external stores. That keeps the value correct on the very first client render
   instead of flashing the wrong one for a frame. */
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false,
  );
}
