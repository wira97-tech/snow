import type { Clip, Range, Track } from "./types";

/* ============================================================================
   Easing curves.

   These are the literal cubic-bezier control points the reference ships in its
   timeline JSON (`ease: "custom 0.5,0,0.5,1"`). They come out of an animator's
   graph editor, which is exactly why the motion does not read like a CSS
   preset. `cubic(...)` is resolved to a GSAP CustomEase in player.ts.
   ========================================================================== */
export const E = {
  linear: "none",
  /** symmetric in-out, the workhorse for element fades */
  inOut: "cubic(0.5,0,0.5,1)",
  /** hard out, for anything arriving in frame */
  arrive: "cubic(0.3,0,0.2,1)",
  /** very long tail, for camera moves */
  camera: "cubic(0.36,0,0.12,1)",
  /** fast start, long settle. the reference uses this on particle time */
  burst: "cubic(0.2775,0,0.75,0.5)",
  /** slow start then drop, for hard exits */
  fall: "power4.in",
} as const;

/** Shorthand for the overwhelmingly common case: fade one element. */
const fade = (target: string, at: number, segments: Track["segments"]): Track => ({
  target,
  prop: "opacity",
  at,
  segments,
});

/* ============================================================================
   LOADING

   Two beats, the way the reference splits `transitionIn` from
   `transitionInBanner`:

     0  to  52   the crest, the rule, the bar and the line under it
     52 to 120   the crest retires, the wordmark arrives, "click anywhere"
     130 to 156  exit

   The wordmark is deliberately absent from the first beat. A loading screen
   that already shows you the title has nothing left to give you when it
   finishes.
   ========================================================================== */
export const LOADING: Clip = {
  name: "loading",
  cues: [{ frame: 60, fire: "chime" }],
  tracks: [
    fade(".load-crest", 4, [
      { start: 0, end: 34, from: 0, to: 1, ease: E.arrive },
      { start: 34, end: 50, from: 1, to: 1, ease: E.linear },
      { start: 50, end: 74, from: 1, to: 0, ease: E.inOut },
    ]),
    {
      target: ".load-crest",
      prop: "scale",
      at: 4,
      segments: [
        { start: 0, end: 52, from: 1.12, to: 1, ease: E.camera },
        { start: 52, end: 56, from: 1, to: 1, ease: E.linear },
        { start: 56, end: 74, from: 1, to: 0.9, ease: E.inOut },
      ],
    },
    fade(".load-rule", 22, [
      { start: 0, end: 26, from: 0, to: 1, ease: E.inOut },
      { start: 26, end: 32, from: 1, to: 1, ease: E.linear },
      { start: 32, end: 50, from: 1, to: 0, ease: E.linear },
    ]),

    /* The bar arrives, holds while the download runs, then retires.

       All three beats belong to one track. Two tracks writing `opacity` on the
       same element fight, and the loser is whichever GSAP renders first: an
       earlier version split the arrival and the retirement into separate tracks
       and the bar simply never went away. One track per target and property. */
    fade(".load-bar", 28, [
      { start: 0, end: 22, from: 0, to: 1, ease: E.inOut },
      { start: 22, end: 26, from: 1, to: 1, ease: E.linear },
      { start: 26, end: 42, from: 1, to: 0, ease: E.linear },
    ]),
    fade(".load-tagline", 40, [
      { start: 0, end: 24, from: 0, to: 1, ease: E.arrive },
      { start: 24, end: 26, from: 1, to: 1, ease: E.linear },
      { start: 26, end: 42, from: 1, to: 0, ease: E.linear },
    ]),

    /* Title beat. Plays once the bar has visibly reached 100. */
    fade(".load-title", 66, [{ start: 0, end: 34, from: 0, to: 1, ease: E.arrive }]),
    {
      target: ".load-title",
      prop: "scale",
      at: 66,
      segments: [
        { start: 0, end: 46, from: 1.06, to: 1, ease: E.camera },
        { start: 46, end: 118, from: 1, to: 1, ease: E.linear },
        { start: 118, end: 144, from: 1, to: 1.14, ease: E.fall },
      ],
    },
    fade(".load-continue", 96, [{ start: 0, end: 24, from: 0, to: 1, ease: E.inOut }]),

    /* Exit. */
    fade(".load-root", 130, [{ start: 0, end: 24, from: 1, to: 0, ease: E.linear }]),
  ],
};

export const LOADING_RANGES = {
  in: [0, 52] as Range,
  banner: [52, 124] as Range,
  out: [130, 156] as Range,
};

/* ============================================================================
   INDEX

   Ported from the reference's `main` clip, frame numbers included.
   `transitionIn` scrubs 0 to 120, `transitionOut` picks the same clip up at 130
   and runs to 171. One authored shot, two windows: the exit is a free, exact
   mirror of the entrance.

       cut holds ████████
       cut clears        ██████████
       key visual         ████████
       focus + grade         ████████████████
       ornaments                   ███████████████
       button                                    ██████

   Nothing waits for the thing before it to finish. That is the entire trick.

   The focus resolve and the colour grade are one tween, because the soft plate
   carries the grade in its pixels. No filter, no mask, nothing to re-raster:
   every plate in this clip is decoded once and then only faded.
   ========================================================================== */
export const INDEX: Clip = {
  name: "index",
  cues: [
    { frame: 18, fire: "whoosh" },
    { frame: 92, fire: "chime" },
  ],
  tracks: [
    /* The fill holds opaque for eight frames after the swap, so the scene
       underneath is exchanged behind a solid frame and the key visual is only
       ever seen emerging from it. */
    fade(".cut-fill", 0, [
      { start: 0, end: 8, from: 1, to: 1, ease: E.linear },
      { start: 8, end: 44, from: 1, to: 0, ease: E.inOut },
      { start: 44, end: 148, from: 0, to: 0, ease: E.linear },
      { start: 148, end: 171, from: 0, to: 1, ease: E.linear },
    ]),
    fade(".kv", 4, [{ start: 0, end: 22, from: 0, to: 1, ease: E.linear }]),

    /* Camera settles forward. The reference bakes this out of Cinema 4D as a
       per-frame position track; here it is a scale on the key visual. */
    {
      target: ".kv-cam",
      prop: "scale",
      at: 6,
      segments: [
        { start: 0, end: 98, from: 1.16, to: 1, ease: E.camera },
        { start: 98, end: 136, from: 1, to: 1, ease: E.linear },
        { start: 136, end: 165, from: 1, to: 1.07, ease: E.fall },
      ],
    },

    /* Focus and grade resolve together, because the soft plate carries the
       grade baked into the bitmap. One tween does the work of the reference's
       blur uniform and its `colorCSB` uniform, with no filter and no mask.

       The hold has to reach past frame 120, because that is where
       `transitionIn` stops. Anything that starts moving before it belongs to
       the exit and will leave the settled scene mid-gesture: an earlier version
       began the re-blur at frame 101 and the hall sat permanently soft. */
    fade(".kv-soft", 18, [
      { start: 0, end: 62, from: 1, to: 0, ease: E.arrive },
      { start: 62, end: 118, from: 0, to: 0, ease: E.linear },
      { start: 118, end: 148, from: 0, to: 1, ease: E.inOut },
    ]),

    fade(".aurora", 10, [{ start: 0, end: 80, from: 0.2, to: 0.62, ease: E.arrive }]),
    fade(".spotlight", 0, [{ start: 0, end: 12, from: 0, to: 0, ease: E.linear }]),

    fade(".scene-orn", 32, [
      { start: 0, end: 58, from: 0, to: 1, ease: E.inOut },
      { start: 58, end: 99, from: 1, to: 1, ease: E.linear },
      { start: 99, end: 114, from: 1, to: 0, ease: E.linear },
    ]),
    fade(".scrim-side", 32, [
      { start: 0, end: 58, from: 0, to: 1, ease: E.inOut },
      { start: 58, end: 99, from: 1, to: 1, ease: E.linear },
      { start: 99, end: 114, from: 1, to: 0, ease: E.linear },
    ]),
    fade(".scene-cta", 92, [
      { start: 0, end: 25, from: 0, to: 1, ease: E.inOut },
      { start: 25, end: 39, from: 1, to: 1, ease: E.linear },
      { start: 39, end: 58, from: 1, to: 0, ease: E.linear },
    ]),
    fade(".scrim-bottom", 92, [
      { start: 0, end: 25, from: 0, to: 1, ease: E.inOut },
      { start: 25, end: 39, from: 1, to: 1, ease: E.linear },
      { start: 39, end: 58, from: 1, to: 0, ease: E.linear },
    ]),
  ],
};

export const INDEX_RANGES = {
  in: [0, 120] as Range,
  out: [130, 171] as Range,
};

/* ============================================================================
   CUT

   Port of `page_cut_1`. One second, three tracks, and it does more work than
   any other second on the page: it hides the fact that two entirely different
   compositions just swapped.
   ========================================================================== */
export const CUT: Clip = {
  name: "cut",
  cues: [{ frame: 0, fire: "whoosh" }],
  tracks: [
    fade(".streak-canvas", 0, [
      { start: 0, end: 9, from: 0, to: 1, ease: E.linear },
      { start: 9, end: 26, from: 1, to: 1, ease: E.linear },
      { start: 26, end: 34, from: 1, to: 0, ease: E.linear },
    ]),
    {
      target: ".streak-canvas",
      prop: "--streak",
      at: 0,
      segments: [{ start: 0, end: 32, from: 0, to: 1, ease: E.burst }],
    },
    fade(".cut-fill", 8, [{ start: 0, end: 22, from: 0, to: 1, ease: E.inOut }]),
  ],
};

export const CUT_RANGES = { in: [0, 34] as Range };

/* ============================================================================
   CHAPTER

   The reference bakes all six chapters into one 870 frame clip and scrubs a
   different 100 frame window per chapter. It can do that because an animator
   authored a fixed camera path. Ours is data driven, so the clip is generated
   per move. Same structure, same 100 frame budget, same defocus through the
   move that makes a translate read as a lens.
   ========================================================================== */
export type Framing = {
  /** camera offset in design px */
  x: number;
  y: number;
  scale: number;
  /** where the key light lands, in design px on the 1920 x 1080 key visual */
  spotX: number;
  spotY: number;
  /** aurora hue rotation for this chapter */
  hue: number;
  /** 0 = caption on the left, 1 = caption on the right. Always opposite the
      key light, so the copy never covers the person it is about. */
  flip: 0 | 1;
};

/** design px -> rem, since 1rem is 100 design px */
const rem = (px: number) => px / 100;

export function buildChapterClip(
  from: Framing,
  to: Framing,
  mode: "enter" | "move" = "move",
): Clip {
  const entering = mode === "enter";

  return {
    name: "chapter",
    cues: entering ? [{ frame: 6, fire: "thud" }] : [{ frame: 2, fire: "page" }],
    tracks: [
      ...(entering
        ? [
            fade(".cut-fill", 0, [
              { start: 0, end: 6, from: 1, to: 1, ease: E.linear },
              { start: 6, end: 36, from: 1, to: 0, ease: E.inOut },
            ]),
            fade(".kv", 0, [{ start: 0, end: 10, from: 1, to: 1, ease: E.linear }]),
          ]
        : []),

      /* Camera. Design px converted to rem, because 1rem is 100 design px, so a
         framing authored against the artwork is correct at every viewport. */
      {
        target: ".kv-cam",
        prop: "x",
        at: 0,
        unit: "rem",
        segments: [{ start: 0, end: 88, from: rem(from.x), to: rem(to.x), ease: E.camera }],
      },
      {
        target: ".kv-cam",
        prop: "y",
        at: 0,
        unit: "rem",
        segments: [{ start: 0, end: 88, from: rem(from.y), to: rem(to.y), ease: E.camera }],
      },
      {
        target: ".kv-cam",
        prop: "scale",
        at: 0,
        segments: [{ start: 0, end: 88, from: from.scale, to: to.scale, ease: E.camera }],
      },

      /* The light travels ahead of the camera and lands a beat before the
         caption. Moving the key light is what says "look here"; the camera
         drift only supplies parallax.

         This is a transform on an oversized gradient rather than an animated
         gradient position, so moving it costs nothing. */
      {
        target: ".spotlight",
        prop: "--sx",
        at: 0,
        segments: [{ start: 0, end: 74, from: from.spotX, to: to.spotX, ease: E.arrive }],
      },
      {
        target: ".spotlight",
        prop: "--sy",
        at: 0,
        segments: [{ start: 0, end: 74, from: from.spotY, to: to.spotY, ease: E.arrive }],
      },
      fade(".spotlight", 0, entering
        ? [{ start: 0, end: 62, from: 0, to: 1, ease: E.arrive }]
        : [
            { start: 0, end: 22, from: 1, to: 0.42, ease: E.inOut },
            { start: 22, end: 78, from: 0.42, to: 1, ease: E.arrive },
          ]),

      {
        target: ".aurora",
        prop: "--hue",
        at: 0,
        segments: [{ start: 0, end: 90, from: from.hue, to: to.hue, ease: E.linear }],
      },

      /* Defocus through the move, refocus on arrival. Without this a camera
         move reads as a CSS translate; with it, it reads as a lens. */
      fade(".kv-soft", 0, entering
        ? [{ start: 0, end: 80, from: 1, to: 0, ease: E.arrive }]
        : [
            { start: 0, end: 26, from: 0, to: 0.72, ease: E.inOut },
            { start: 26, end: 84, from: 0.72, to: 0, ease: E.arrive },
          ]),

      /* The scrim swaps edges inside the window where the old caption has gone
         and the new one has not arrived, so the flip is never seen. One element
         whose gradient angle changes, rather than two crossfaded plates: it
         repaints once per chapter, while it is sitting at zero opacity. */
      {
        target: ".scrim-side",
        prop: "--flip",
        at: 0,
        segments: entering
          ? [{ start: 0, end: 1, from: to.flip, to: to.flip, ease: E.linear }]
          : [{ start: 22, end: 23, from: from.flip, to: to.flip, ease: E.linear }],
      },

      /* Caption crossfade, offset so the old one is gone before the new lands. */
      ...(entering
        ? [
            fade(".chapter-copy", 0, [
              { start: 0, end: 38, from: 0, to: 0, ease: E.linear },
              { start: 38, end: 72, from: 0, to: 1, ease: E.arrive },
            ]),
            fade(".scrim-side", 0, [{ start: 0, end: 40, from: 0, to: 1, ease: E.arrive }]),
          ]
        : [
            fade(".chapter-copy", 0, [
              { start: 0, end: 13, from: 1, to: 0, ease: E.linear },
              { start: 13, end: 38, from: 0, to: 0, ease: E.linear },
              { start: 38, end: 68, from: 0, to: 1, ease: E.arrive },
            ]),
            fade(".scrim-side", 0, [
              { start: 0, end: 16, from: 1, to: 0, ease: E.linear },
              { start: 30, end: 56, from: 0, to: 1, ease: E.arrive },
            ]),
          ]),
      {
        target: ".chapter-copy",
        prop: "y",
        at: 38,
        unit: "rem",
        segments: [{ start: 0, end: 34, from: 0.34, to: 0, ease: E.arrive }],
      },
    ],
  };
}

export const CHAPTER_RANGES = { move: [0, 100] as Range };

/* ============================================================================
   CLOSING
   Port of the reference's `schedule` clip: in 0 to 60, out 70 to 96.
   ========================================================================== */
export const CLOSING: Clip = {
  name: "closing",
  cues: [{ frame: 12, fire: "chime" }],
  tracks: [
    fade(".cut-fill", 0, [
      { start: 0, end: 6, from: 1, to: 1, ease: E.linear },
      { start: 6, end: 34, from: 1, to: 0, ease: E.inOut },
      { start: 34, end: 78, from: 0, to: 0, ease: E.linear },
      { start: 78, end: 96, from: 0, to: 1, ease: E.linear },
    ]),
    fade(".panel", 8, [
      { start: 0, end: 34, from: 0, to: 1, ease: E.arrive },
      { start: 34, end: 62, from: 1, to: 1, ease: E.linear },
      { start: 62, end: 80, from: 1, to: 0, ease: E.linear },
    ]),
    {
      target: ".panel",
      prop: "y",
      at: 8,
      unit: "rem",
      segments: [{ start: 0, end: 40, from: 0.56, to: 0, ease: E.camera }],
    },
    /* The camera comes back to centre as part of the move. It arrives here from
       whichever of the six it was last framing, and a 1.02 scale is nowhere near
       enough overfill to cover a chapter's offset: the closing card used to sit
       over a key visual with a bare strip of background down one side.

       It is a snap rather than a tween because there is no "from current value"
       in this data model, and the fill is still fully opaque at frame 0. */
    {
      target: ".kv-cam",
      prop: "x",
      at: 0,
      unit: "rem",
      segments: [{ start: 0, end: 6, from: 0, to: 0, ease: E.linear }],
    },
    {
      target: ".kv-cam",
      prop: "y",
      at: 0,
      unit: "rem",
      segments: [{ start: 0, end: 6, from: 0, to: 0, ease: E.linear }],
    },
    {
      target: ".kv-cam",
      prop: "scale",
      at: 0,
      segments: [{ start: 0, end: 60, from: 1.1, to: 1.02, ease: E.camera }],
    },
    /* The panel needs a soft plate behind it, so the focus goes the other way
       here: the soft copies come back rather than retiring. */
    fade(".kv-soft", 0, [{ start: 0, end: 44, from: 0.15, to: 0.76, ease: E.inOut }]),
    fade(".spotlight", 0, [{ start: 0, end: 20, from: 0, to: 0, ease: E.linear }]),
    fade(".scrim-side", 0, [{ start: 0, end: 20, from: 0, to: 0, ease: E.linear }]),
  ],
};

export const CLOSING_RANGES = {
  in: [0, 60] as Range,
  out: [70, 96] as Range,
};
