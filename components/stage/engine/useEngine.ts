"use client";

import { gsap } from "gsap";
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import {
  CUT,
  INDEX,
  LOADING,
  RESERVE,
  buildChapterClip,
  type Framing,
} from "./clips";
import { buildTimeline, playRange, seekFrame } from "./player";
import { audio } from "./audio";
import type { CueName, Range } from "./types";

export type ClipName = "loading" | "index" | "cut" | "reserve";

const STATIC: Record<ClipName, typeof INDEX> = {
  loading: LOADING,
  index: INDEX,
  cut: CUT,
  reserve: RESERVE,
};

export type Engine = {
  play: (clip: ClipName, range: Range) => Promise<void>;
  playChapter: (from: Framing, to: Framing, mode?: "enter" | "move") => Promise<void>;
  set: (vars: Record<string, string | number>) => void;
  /** Park a clip on an exact frame without animating. Used by the debug hook. */
  seek: (clip: ClipName, frame: number) => void;
};

/**
 * Owns every timeline on the page.
 *
 * The four static clips are built once against the stage root. Chapter moves
 * are generated per transition because their framings come from data rather
 * than from a baked camera path, so those timelines are killed after use.
 *
 * Under `prefers-reduced-motion` nothing is scrubbed: every call parks the
 * timeline on its end frame, so the page still reaches the correct visual state
 * without a four second camera move.
 */
export function useEngine(
  rootRef: React.RefObject<HTMLElement | null>,
  reduced: boolean,
): Engine {
  const clips = useRef<Partial<Record<ClipName, gsap.core.Timeline>>>({});
  const ctxRef = useRef<gsap.Context | null>(null);

  /* Read inside the play callbacks rather than closed over, so a change to the
     media query does not churn the engine identity and replay a clip. */
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  const onCue = useCallback((cue: CueName) => audio.play(cue), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      (Object.keys(STATIC) as ClipName[]).forEach((name) => {
        clips.current[name] = buildTimeline(STATIC[name], root, onCue);
      });
    }, rootRef);

    ctxRef.current = ctx;

    return () => {
      Object.values(clips.current).forEach((tl) => tl?.kill());
      clips.current = {};
      ctx.revert();
      ctxRef.current = null;
    };
  }, [rootRef, onCue]);

  const play = useCallback<Engine["play"]>(async (clip, range) => {
    const tl = clips.current[clip];
    if (!tl) return;
    await playRange(tl, range, { instant: reducedRef.current });
  }, []);

  const playChapter = useCallback<Engine["playChapter"]>(
    async (from, to, mode = "move") => {
      const root = rootRef.current;
      if (!root) return;

      const tl = buildTimeline(buildChapterClip(from, to, mode), root, onCue);
      try {
        await playRange(tl, [0, 100], { instant: reducedRef.current });
      } finally {
        tl.kill();
      }
    },
    [rootRef, onCue],
  );

  const set = useCallback<Engine["set"]>(
    (vars) => {
      const root = rootRef.current;
      if (root) gsap.set(root, vars);
    },
    [rootRef],
  );

  const seek = useCallback<Engine["seek"]>((clip, frame) => {
    const tl = clips.current[clip];
    if (tl) seekFrame(tl, frame);
  }, []);

  /* Stable identity. Without this the object is new on every render, and any
     effect that depends on the engine replays its clip on every keystroke of
     state the page produces. */
  return useMemo(
    () => ({ play, playChapter, set, seek }),
    [play, playChapter, set, seek],
  );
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
