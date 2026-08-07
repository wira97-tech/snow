/**
 * Timeline data model.
 *
 * Ported from the shape HoYoverse event pages use: an animation clip is *data*,
 * not code. A clip owns a list of tracks, a track owns a property path and a
 * list of segments, and a segment is two keyframes plus an easing curve.
 *
 * The difference is what a track points at. The reference resolves a path like
 * `kv_eff.material.uniforms.blur.value` against a Three.js scene graph. Here the
 * "scene graph" is a set of CSS custom properties on a single stage element, and
 * every visual layer reads them. Same idea, one animated source of truth.
 */

export const FPS = 30;

export type Segment = {
  /** Frame this segment begins, relative to the owning track's `at`. */
  start: number;
  /** Frame this segment ends. */
  end: number;
  from: number;
  to: number;
  /** GSAP ease id, or a `cubic(a,b,c,d)` curve exported from a graph editor. */
  ease?: string;
};

export type Track = {
  /** CSS custom property written on the stage root. */
  prop: string;
  /** Absolute frame offset of this track inside the clip. */
  at: number;
  /** Appended to every value, e.g. `px` or `deg`. */
  unit?: string;
  segments: Segment[];
};

export type CueName = "whoosh" | "chime" | "thud" | "page";

export type Cue = { frame: number; fire: CueName };

export type Clip = {
  name: string;
  tracks: Track[];
  cues?: Cue[];
};

/** A named frame window inside a clip. `transitionIn` / `transitionOut` etc. */
export type Range = readonly [start: number, end: number];
