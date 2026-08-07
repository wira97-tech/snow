/**
 * Timeline data model.
 *
 * Ported from the shape HoYoverse event pages use: an animation clip is *data*,
 * not code. A clip owns tracks, a track owns a target and a list of segments,
 * and a segment is two keyframes plus an easing curve.
 *
 * The difference is what a track points at. The reference resolves a path like
 * `kv_eff.material.uniforms.blur.value` against a Three.js scene graph and hands
 * it to a shader. There is no shader here, so a track points at a DOM element
 * and animates a property the compositor can handle on its own.
 *
 * An earlier version of this file pointed every track at a CSS custom property
 * on the stage root and let the layers read them. It read beautifully and it
 * stuttered: a custom property write invalidates inherited style for the whole
 * subtree, and worse, `filter: contrast(var(--x))` on a full-bleed image forces
 * a re-raster of two million pixels every frame. Targets are elements now, and
 * the properties are the two the compositor animates for free.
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

/**
 * A track owns one property on one target for the whole clip.
 *
 * That is a rule, not a convention. Two tracks writing the same property of the
 * same element produce overlapping tweens, and which one wins is whichever GSAP
 * renders last. Put every beat in one track and use hold segments (`from` equal
 * to `to`) for the gaps between them.
 */
export type Track = {
  /**
   * CSS selector, resolved inside the stage at build time. `"root"` targets the
   * stage element itself, which is only used for the handful of values that
   * genuinely have to be custom properties.
   */
  target: string;
  /**
   * `opacity`, `scale`, `x`, `y` (GSAP transform shorthands), or a
   * `--custom-property`. Prefer the first four: they composite.
   */
  prop: string;
  /** Absolute frame offset of this track inside the clip. */
  at: number;
  /** Appended to every value, e.g. `rem`. */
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
