import type { Clip, Range } from "./types";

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

/* ============================================================================
   LOADING

   The bar itself is driven by real asset progress, not by this clip. What the
   clip owns is the choreography around it: wordmark, rule, bar chrome, and the
   slogan beat that plays once preloading actually finishes.
   ========================================================================== */
export const LOADING: Clip = {
  name: "loading",
  cues: [{ frame: 54, fire: "chime" }],
  tracks: [
    {
      prop: "--load-mark",
      at: 4,
      segments: [{ start: 0, end: 34, from: 0, to: 1, ease: E.arrive }],
    },
    {
      prop: "--load-mark-scale",
      at: 4,
      segments: [{ start: 0, end: 52, from: 1.09, to: 1, ease: E.camera }],
    },
    {
      prop: "--load-rule",
      at: 22,
      segments: [{ start: 0, end: 26, from: 0, to: 1, ease: E.inOut }],
    },
    {
      prop: "--load-bar",
      at: 28,
      segments: [{ start: 0, end: 22, from: 0, to: 1, ease: E.inOut }],
    },
    /* Slogan beat. Plays only once the bar has visibly reached 100.

       This is the one handoff on the page that is sequential rather than
       overlapped: the bar and the slogan occupy the same line, and two pieces
       of legible text crossfading in the same spot reads as a bug rather than
       as choreography. Everything else on this page overlaps. */
    {
      prop: "--load-bar",
      at: 54,
      segments: [{ start: 0, end: 16, from: 1, to: 0, ease: E.linear }],
    },
    {
      prop: "--load-slogan",
      at: 72,
      segments: [{ start: 0, end: 30, from: 0, to: 1, ease: E.arrive }],
    },
    {
      prop: "--load-cta",
      at: 92,
      segments: [{ start: 0, end: 24, from: 0, to: 1, ease: E.inOut }],
    },
    /* Exit. */
    {
      prop: "--load-opacity",
      at: 130,
      segments: [{ start: 0, end: 24, from: 1, to: 0, ease: E.linear }],
    },
    {
      prop: "--load-mark-scale",
      at: 130,
      segments: [{ start: 0, end: 26, from: 1, to: 1.14, ease: E.fall }],
    },
  ],
};

export const LOADING_RANGES = {
  /** wordmark, rule and bar chrome arrive */
  in: [0, 52] as Range,
  /** progress finished: bar retires, slogan and enter button arrive */
  banner: [52, 120] as Range,
  /** hand off to the cut */
  out: [130, 156] as Range,
};

/* ============================================================================
   INDEX

   This is a direct port of the reference's `main` clip, frame numbers included.
   `transitionIn` scrubs 0 to 120, `transitionOut` picks the same clip up at 130
   and runs to 171. One authored shot, two windows: the symmetry of the exit is
   free, and the animator sees the whole move rather than two disconnected
   halves.

   Notice the overlap. Nothing waits for the thing before it to finish:

       cut fade    0 ......... 36
       grading       15 .............. 75
       focus sweep      20 ................. 90
       ornaments           32 ............... 90
       button                        92 ..... 117

   That is the entire trick. The frame never sits still for four seconds.
   ========================================================================== */
export const INDEX: Clip = {
  name: "index",
  cues: [
    { frame: 18, fire: "whoosh" },
    { frame: 92, fire: "chime" },
  ],
  tracks: [
    {
      prop: "--cut-opacity",
      at: 0,
      segments: [
        { start: 0, end: 36, from: 1, to: 0, ease: E.linear },
        { start: 36, end: 151, from: 0, to: 0, ease: E.linear },
        { start: 151, end: 171, from: 0, to: 1, ease: E.linear },
      ],
    },
    {
      prop: "--kv-opacity",
      at: 0,
      segments: [{ start: 0, end: 22, from: 0, to: 1, ease: E.linear }],
    },
    /* Camera settles forward. The reference bakes this out of Cinema 4D as a
       per-frame position track; here it is a scale on the key visual. */
    {
      prop: "--kv-cam-scale",
      at: 6,
      segments: [
        { start: 0, end: 98, from: 1.16, to: 1, ease: E.camera },
        { start: 98, end: 136, from: 1, to: 1, ease: E.linear },
        { start: 136, end: 165, from: 1, to: 1.07, ease: E.fall },
      ],
    },
    /* Rack focus. The blurred copy of the key visual is revealed through a
       gradient mask, so what actually animates is the mask position rather than
       a blur radius. Same read, a fraction of the paint cost. */
    {
      prop: "--kv-blur-mask",
      at: 20,
      segments: [
        { start: 0, end: 70, from: 0, to: 1, ease: E.arrive },
        { start: 70, end: 101, from: 1, to: 1, ease: E.linear },
        { start: 101, end: 131, from: 1, to: 0, ease: E.inOut },
      ],
    },
    /* Colour grade. The reference animates a `colorCSB` uniform from
       [-0.6, 0, +0.1] back to neutral. These are the CSS filter equivalents. */
    {
      prop: "--kv-contrast",
      at: 15,
      segments: [{ start: 0, end: 60, from: 0.62, to: 1, ease: E.inOut }],
    },
    {
      prop: "--kv-saturate",
      at: 15,
      segments: [{ start: 0, end: 60, from: 0.32, to: 1, ease: E.inOut }],
    },
    {
      prop: "--kv-brightness",
      at: 15,
      segments: [{ start: 0, end: 60, from: 1.12, to: 1, ease: E.inOut }],
    },
    {
      prop: "--vignette",
      at: 0,
      segments: [{ start: 0, end: 66, from: 1.25, to: 0.88, ease: E.inOut }],
    },
    {
      prop: "--aurora-lift",
      at: 10,
      segments: [{ start: 0, end: 80, from: 0.1, to: 0.62, ease: E.arrive }],
    },
    {
      prop: "--orn-opacity",
      at: 32,
      segments: [
        { start: 0, end: 58, from: 0, to: 1, ease: E.inOut },
        { start: 58, end: 99, from: 1, to: 1, ease: E.linear },
        { start: 99, end: 114, from: 1, to: 0, ease: E.linear },
      ],
    },
    {
      prop: "--cta-opacity",
      at: 92,
      segments: [
        { start: 0, end: 25, from: 0, to: 1, ease: E.inOut },
        { start: 25, end: 39, from: 1, to: 1, ease: E.linear },
        { start: 39, end: 58, from: 1, to: 0, ease: E.linear },
      ],
    },
  ],
};

export const INDEX_RANGES = {
  in: [0, 120] as Range,
  out: [130, 171] as Range,
};

/* ============================================================================
   CUT

   Port of `page_cut_1`. One second, three tracks, and it does more work than
   any other second on the page: it hides the fact that two completely different
   compositions just swapped.

   `--streak` drives a canvas of elongated bezier particles. The reference's
   BEZIER_PARTICLE material is configured with `size: [10, 500]`, which is not a
   dot, it is a 10 by 500 streak. Speed lines.
   ========================================================================== */
export const CUT: Clip = {
  name: "cut",
  cues: [{ frame: 0, fire: "whoosh" }],
  tracks: [
    {
      prop: "--streak-opacity",
      at: 0,
      segments: [
        { start: 0, end: 9, from: 0, to: 1, ease: E.linear },
        { start: 9, end: 26, from: 1, to: 1, ease: E.linear },
        { start: 26, end: 34, from: 1, to: 0, ease: E.linear },
      ],
    },
    {
      prop: "--streak",
      at: 0,
      segments: [{ start: 0, end: 32, from: 0, to: 1, ease: E.burst }],
    },
    {
      prop: "--cut-opacity",
      at: 10,
      segments: [{ start: 0, end: 20, from: 0, to: 1, ease: E.linear }],
    },
  ],
};

export const CUT_RANGES = { in: [0, 34] as Range };

/* ============================================================================
   CHAPTER

   The reference bakes all six chapters into one 870 frame clip and scrubs a
   different 100 frame window per chapter. It can do that because an animator
   authored a fixed camera path.

   Ours is data driven: each chapter names a framing on the key visual, so the
   clip has to be generated per move. Same structure, same 100 frame budget,
   same defocus-through-the-move that makes a translate read as a camera.
   ========================================================================== */
export type Framing = {
  /** camera offset in design px, applied to the key visual */
  x: number;
  y: number;
  scale: number;
  /** where the light lands, in design px on the 1920 x 1080 key visual */
  spotX: number;
  spotY: number;
  /** aurora hue rotation for this chapter */
  hue: number;
  /** 0 = caption on the left, 1 = caption on the right. Always opposite the
      key light, so the copy never covers the person it is about. */
  flip: 0 | 1;
};

/**
 * `enter` arrives out of a cut with nothing on screen yet, so the light and the
 * caption come up from zero and the fill has to be pulled back.
 * `move` is chapter to chapter, where both are already live and the only job is
 * to get the old caption out before the new one lands.
 */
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
            {
              prop: "--cut-opacity",
              at: 0,
              segments: [{ start: 0, end: 30, from: 1, to: 0, ease: E.linear }],
            },
            {
              prop: "--kv-opacity",
              at: 0,
              segments: [{ start: 0, end: 16, from: 1, to: 1, ease: E.linear }],
            },
          ]
        : []),
      /* Camera coordinates are plain design pixels. CSS multiplies them by the
         stage unit, so a framing authored against the 1920 wide key visual is
         correct at every viewport size. */
      {
        prop: "--kv-cam-x",
        at: 0,
        segments: [{ start: 0, end: 88, from: from.x, to: to.x, ease: E.camera }],
      },
      {
        prop: "--kv-cam-y",
        at: 0,
        segments: [{ start: 0, end: 88, from: from.y, to: to.y, ease: E.camera }],
      },
      {
        prop: "--kv-cam-scale",
        at: 0,
        segments: [{ start: 0, end: 88, from: from.scale, to: to.scale, ease: E.camera }],
      },
      {
        prop: "--aurora-hue",
        at: 0,
        segments: [{ start: 0, end: 90, from: from.hue, to: to.hue, ease: E.linear }],
      },
      /* The light travels ahead of the camera and lands a beat before the
         caption does. Moving the key light is what actually says "look here";
         the camera drift only supplies parallax. */
      {
        prop: "--spot-x",
        at: 0,
        segments: [{ start: 0, end: 74, from: from.spotX, to: to.spotX, ease: E.arrive }],
      },
      {
        prop: "--spot-y",
        at: 0,
        segments: [{ start: 0, end: 74, from: from.spotY, to: to.spotY, ease: E.arrive }],
      },
      /* The scrim swaps sides during the window where the caption is already
         gone and the next one has not arrived. Nobody sees it move. */
      {
        prop: "--scrim-flip",
        at: 0,
        segments: entering
          ? [{ start: 0, end: 1, from: to.flip, to: to.flip, ease: E.linear }]
          : [{ start: 14, end: 34, from: from.flip, to: to.flip, ease: E.linear }],
      },
      {
        prop: "--spot",
        at: 0,
        segments: entering
          ? [{ start: 0, end: 62, from: 0, to: 1, ease: E.arrive }]
          : [
              { start: 0, end: 22, from: 1, to: 0.42, ease: E.inOut },
              { start: 22, end: 78, from: 0.42, to: 1, ease: E.arrive },
            ],
      },
      /* Defocus through the move, refocus on arrival. Without this the camera
         reads as a CSS translate. With it, it reads as a lens. */
      {
        prop: "--kv-blur-mask",
        at: 0,
        segments: entering
          ? [{ start: 0, end: 80, from: 0.15, to: 1, ease: E.arrive }]
          : [
              { start: 0, end: 26, from: 1, to: 0.3, ease: E.inOut },
              { start: 26, end: 84, from: 0.3, to: 1, ease: E.arrive },
            ],
      },
      /* Caption crossfade, offset so the old one is gone before the new lands */
      {
        prop: "--chapter-opacity",
        at: 0,
        segments: entering
          ? [
              { start: 0, end: 38, from: 0, to: 0, ease: E.linear },
              { start: 38, end: 72, from: 0, to: 1, ease: E.arrive },
            ]
          : [
              { start: 0, end: 13, from: 1, to: 0, ease: E.linear },
              { start: 13, end: 38, from: 0, to: 0, ease: E.linear },
              { start: 38, end: 68, from: 0, to: 1, ease: E.arrive },
            ],
      },
      {
        prop: "--chapter-rise",
        at: 38,
        segments: [{ start: 0, end: 34, from: 34, to: 0, ease: E.arrive }],
      },
    ],
  };
}

export const CHAPTER_RANGES = {
  /** The chapter caption swaps at frame 26, which is why it is safe to change
      React state at that point without the user seeing the switch. */
  swapAt: 26,
  move: [0, 100] as Range,
};

/* ============================================================================
   RESERVE
   Port of the reference's `schedule` clip: in 0 to 60, out 70 to 96.
   ========================================================================== */
export const RESERVE: Clip = {
  name: "reserve",
  cues: [{ frame: 12, fire: "chime" }],
  tracks: [
    {
      prop: "--cut-opacity",
      at: 0,
      segments: [
        { start: 0, end: 30, from: 1, to: 0, ease: E.linear },
        { start: 30, end: 78, from: 0, to: 0, ease: E.linear },
        { start: 78, end: 96, from: 0, to: 1, ease: E.linear },
      ],
    },
    {
      prop: "--panel-opacity",
      at: 8,
      segments: [
        { start: 0, end: 34, from: 0, to: 1, ease: E.arrive },
        { start: 34, end: 62, from: 1, to: 1, ease: E.linear },
        { start: 62, end: 80, from: 1, to: 0, ease: E.linear },
      ],
    },
    {
      prop: "--panel-rise",
      at: 8,
      segments: [{ start: 0, end: 40, from: 56, to: 0, ease: E.camera }],
    },
    {
      prop: "--kv-cam-scale",
      at: 0,
      segments: [{ start: 0, end: 60, from: 1.1, to: 1.02, ease: E.camera }],
    },
    {
      prop: "--kv-blur-mask",
      at: 0,
      segments: [{ start: 0, end: 44, from: 0.85, to: 0.24, ease: E.inOut }],
    },
  ],
};

export const RESERVE_RANGES = {
  in: [0, 60] as Range,
  out: [70, 96] as Range,
};
