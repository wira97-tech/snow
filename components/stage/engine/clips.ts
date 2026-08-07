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
   ========================================================================== */
export const LOADING: Clip = {
  name: "loading",
  cues: [{ frame: 54, fire: "chime" }],
  tracks: [
    fade(".load-mark", 4, [{ start: 0, end: 34, from: 0, to: 1, ease: E.arrive }]),
    {
      target: ".load-mark",
      prop: "scale",
      at: 4,
      segments: [{ start: 0, end: 52, from: 1.09, to: 1, ease: E.camera }],
    },
    fade(".load-rule", 22, [{ start: 0, end: 26, from: 0, to: 1, ease: E.inOut }]),
    fade(".load-bar", 28, [{ start: 0, end: 22, from: 0, to: 1, ease: E.inOut }]),

    /* Slogan beat. Plays once the bar has visibly reached 100.

       This is the one handoff on the page that is sequential rather than
       overlapped: the bar and the slogan occupy the same line, and two pieces
       of legible text crossfading in the same spot reads as a bug rather than
       as choreography. Everything else here overlaps. */
    fade(".load-bar", 54, [{ start: 0, end: 16, from: 1, to: 0, ease: E.linear }]),
    fade(".load-slogan", 72, [{ start: 0, end: 30, from: 0, to: 1, ease: E.arrive }]),
    fade(".load-cta", 92, [{ start: 0, end: 24, from: 0, to: 1, ease: E.inOut }]),

    /* Exit. */
    fade(".load-root", 130, [{ start: 0, end: 24, from: 1, to: 0, ease: E.linear }]),
    {
      target: ".load-mark",
      prop: "scale",
      at: 130,
      segments: [{ start: 0, end: 26, from: 1, to: 1.14, ease: E.fall }],
    },
  ],
};

export const LOADING_RANGES = {
  in: [0, 52] as Range,
  banner: [52, 120] as Range,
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
       grade resolve         ██████████████
       focus sweep A           ██████████
       focus sweep B                 ██████████
       ornaments                   ███████████████
       button                                    ██████

   Nothing waits for the thing before it to finish. That is the entire trick.

   Two of these deserve a note, because they are the reason this plays at 60fps
   rather than at 25:

   The grade is not an animated `filter`. It is a second copy of the key visual
   carrying a *static* filter, with the ungraded copy fading in on top of it.
   The focus sweep is not an animated `mask-image`. It is two pre-blurred copies
   carrying *static* masks, fading out on a stagger. Every raster in this clip
   is produced once; only opacity changes.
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

    /* Grade resolve: the ungraded copy fades in over the graded one. */
    fade(".kv-plain", 15, [
      { start: 0, end: 60, from: 0, to: 1, ease: E.inOut },
      { start: 60, end: 106, from: 1, to: 1, ease: E.linear },
      { start: 106, end: 136, from: 1, to: 0, ease: E.inOut },
    ]),

    /* Focus sweep: two masked soft copies retiring left to right.

       The hold has to reach past frame 120, because that is where
       `transitionIn` stops. Anything that starts moving before it belongs to
       the exit and will leave the settled scene mid-gesture: an earlier version
       began the re-blur at frame 101 and the hall sat permanently soft. */
    fade(".kv-soft-a", 20, [
      { start: 0, end: 46, from: 1, to: 0, ease: E.arrive },
      { start: 46, end: 116, from: 0, to: 0, ease: E.linear },
      { start: 116, end: 146, from: 0, to: 1, ease: E.inOut },
    ]),
    fade(".kv-soft-b", 20, [
      { start: 0, end: 24, from: 1, to: 1, ease: E.linear },
      { start: 24, end: 70, from: 1, to: 0, ease: E.arrive },
      { start: 70, end: 116, from: 0, to: 0, ease: E.linear },
      { start: 116, end: 146, from: 0, to: 1, ease: E.inOut },
    ]),

    fade(".vignette", 0, [{ start: 0, end: 66, from: 0.9, to: 0.63, ease: E.inOut }]),
    fade(".aurora", 10, [{ start: 0, end: 80, from: 0.2, to: 0.62, ease: E.arrive }]),
    fade(".spotlight", 0, [{ start: 0, end: 12, from: 0, to: 0, ease: E.linear }]),

    fade(".scene-orn", 32, [
      { start: 0, end: 58, from: 0, to: 1, ease: E.inOut },
      { start: 58, end: 99, from: 1, to: 1, ease: E.linear },
      { start: 99, end: 114, from: 1, to: 0, ease: E.linear },
    ]),
    fade(".scrim-a", 32, [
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
        prop: "x",
        at: 0,
        unit: "rem",
        segments: [
          { start: 0, end: 74, from: rem(from.spotX - 960), to: rem(to.spotX - 960), ease: E.arrive },
        ],
      },
      {
        target: ".spotlight",
        prop: "y",
        at: 0,
        unit: "rem",
        segments: [
          { start: 0, end: 74, from: rem(from.spotY - 540), to: rem(to.spotY - 540), ease: E.arrive },
        ],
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

      /* Defocus through the move, refocus on arrival. Both soft copies move
         together here: a directional sweep would fight the camera. */
      ...([".kv-soft-a", ".kv-soft-b"] as const).map((sel) =>
        fade(sel, 0, entering
          ? [{ start: 0, end: 80, from: 1, to: 0, ease: E.arrive }]
          : [
              { start: 0, end: 26, from: 0, to: 0.72, ease: E.inOut },
              { start: 26, end: 84, from: 0.72, to: 0, ease: E.arrive },
            ]),
      ),

      /* Caption crossfade, offset so the old one is gone before the new lands.
         The scrim swaps sides inside the same gap, so it is never seen moving. */
      ...(entering
        ? [
            fade(".chapter-copy", 0, [
              { start: 0, end: 38, from: 0, to: 0, ease: E.linear },
              { start: 38, end: 72, from: 0, to: 1, ease: E.arrive },
            ]),
            fade(to.flip ? ".scrim-b" : ".scrim-a", 0, [
              { start: 0, end: 40, from: 0, to: 1, ease: E.arrive },
            ]),
          ]
        : [
            fade(".chapter-copy", 0, [
              { start: 0, end: 13, from: 1, to: 0, ease: E.linear },
              { start: 13, end: 38, from: 0, to: 0, ease: E.linear },
              { start: 38, end: 68, from: 0, to: 1, ease: E.arrive },
            ]),
            fade(from.flip ? ".scrim-b" : ".scrim-a", 0, [
              { start: 0, end: 16, from: 1, to: 0, ease: E.linear },
            ]),
            fade(to.flip ? ".scrim-b" : ".scrim-a", 0, [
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
   RESERVE
   Port of the reference's `schedule` clip: in 0 to 60, out 70 to 96.
   ========================================================================== */
export const RESERVE: Clip = {
  name: "reserve",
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
    {
      target: ".kv-cam",
      prop: "scale",
      at: 0,
      segments: [{ start: 0, end: 60, from: 1.1, to: 1.02, ease: E.camera }],
    },
    /* The panel needs a soft plate behind it, so the focus goes the other way
       here: the soft copies come back rather than retiring. */
    ...([".kv-soft-a", ".kv-soft-b"] as const).map((sel) =>
      fade(sel, 0, [{ start: 0, end: 44, from: 0.15, to: 0.76, ease: E.inOut }]),
    ),
    fade(".spotlight", 0, [{ start: 0, end: 20, from: 0, to: 0, ease: E.linear }]),
    fade(".scrim-a", 0, [{ start: 0, end: 20, from: 0, to: 0, ease: E.linear }]),
    fade(".scrim-b", 0, [{ start: 0, end: 20, from: 0, to: 0, ease: E.linear }]),
  ],
};

export const RESERVE_RANGES = {
  in: [0, 60] as Range,
  out: [70, 96] as Range,
};
