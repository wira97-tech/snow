import type { Framing } from "@/components/stage/engine/clips";

/**
 * All copy and all authored framings live here.
 *
 * The reference pulls every string and every localised image out of a CMS, so
 * the page ships with no hardcoded text. This module is the same idea at project
 * scale: nothing below is written into a component, which is what makes the
 * layout survive a rewrite.
 *
 * This is a profile page for six people, not a live game event. There is no
 * pre-registration, no reward table and no countdown, and none of the copy
 * pretends otherwise.
 */

export const EVENT = {
  wordmark: ["Winter", "Court"],
  wordmarkTail: "Awaits",
  seoTitle: "The Winter Court Awaits",
  seoDescription: "Six of the court, and the road that brought each of them here.",
  studio: "Lanternfall Studio",
} as const;

export const LOADING_COPY = {
  /** Under the bar, the way the reference puts its line under the bar. */
  tagline: "Six of the court, and the road that brought each of them here.",
  preparing: "Preparing the hall",
  /** The title beat. No button: the whole frame is the target. */
  continue: "Click anywhere to continue",
} as const;

export const INDEX_COPY = {
  kicker: "An audience is called",
  lead: "Six of them hold the Winter Court. This is who they are.",
  primary: "Begin the audience",
} as const;

/* ---------------------------------------------------------------------------
   Camera framings.

   `spotX / spotY` are literal coordinates on the 1920 x 1080 key visual, so a
   framing is readable as a fact about the artwork rather than as a magic
   number. The camera itself only follows about a fifth of the way, which is
   enough for parallax without upscaling the source past what it can hold.
   ------------------------------------------------------------------------- */
const CAM_FOLLOW = 0.22;
const CAM_SCALE = 1.28;

function frameOn(spotX: number, spotY: number, hue: number, scale = CAM_SCALE): Framing {
  const limitX = 960 * (scale - 1);
  const limitY = 540 * (scale - 1);
  const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
  return {
    x: clamp(-(spotX - 960) * CAM_FOLLOW, limitX),
    y: clamp(-(spotY - 540) * CAM_FOLLOW * 0.6, limitY),
    scale,
    spotX,
    spotY,
    hue,
    /* The caption goes opposite the key light. The six stand shoulder to
       shoulder across the full width of the artwork, so a fixed caption column
       would sit on top of whoever is being introduced for half the walk. It
       swaps sides at the midpoint instead. */
    flip: spotX <= 960 ? 1 : 0,
  };
}

/** Where the composition rests when no one is being singled out. */
export const NEUTRAL_FRAMING: Framing = {
  x: 0,
  y: 0,
  scale: 1,
  spotX: 960,
  spotY: 470,
  hue: 188,
  flip: 0,
};

export type Chapter = {
  id: number;
  name: string;
  role: string;
  line: string;
  framing: Framing;
};

export const CHAPTERS: Chapter[] = [
  {
    id: 1,
    name: "Ilva Sørensen",
    role: "The Cartographer",
    line: "Charted the northern shelf on foot. Her route notes are still the ones the couriers carry.",
    framing: frameOn(300, 380, 168),
  },
  {
    id: 2,
    name: "Nadira Halim",
    role: "The Archivist",
    line: "Keeps the court record, including the treaties the court would rather nobody read back.",
    framing: frameOn(506, 420, 148),
  },
  {
    id: 3,
    name: "Teodor Kraszny",
    role: "The Signalman",
    line: "Runs the beacon line. When the storm shut the passes, his lamps were the only thing moving.",
    framing: frameOn(748, 300, 196),
  },
  {
    id: 4,
    name: "Aurel Vestrand",
    role: "The Sovereign",
    line: "Holds the Winter Court. Twelve years on the seat, and the gate has opened exactly once.",
    framing: frameOn(1092, 250, 262),
  },
  {
    id: 5,
    name: "Bastian Roelofs",
    role: "The Lensmaker",
    line: "Grinds the observatory glass. He can tell you what the aurora is doing before you look up.",
    framing: frameOn(1420, 340, 292),
  },
  {
    id: 6,
    name: "Rafi Andersen",
    role: "The Herald",
    line: "Carries the summons. Three thousand kilometres of ice road, and he has never arrived late.",
    framing: frameOn(1712, 420, 218),
  },
];

export const CHAPTER_COPY = {
  skip: "Skip to the end",
  advance: "Next",
  finish: "Close the audience",
  counter: (n: number, total: number) => `${n} of ${total}`,
} as const;

/** The closing card. A recap of who you just met, not a reward table. */
export const CLOSING_COPY = {
  title: "The court, in full",
  lead: "Six of them, in the order they stand. The gate stays open behind you.",
  again: "Walk it again",
  hall: "Back to the hall",
  share: "Share the court",
} as const;

export const ABOUT = {
  title: "About this page",
  body: [
    {
      heading: "What this is",
      lines: [
        "A profile page for six people, dressed as a winter court.",
        "Walk the audience to meet each of them in turn, or skip to the end for the full list.",
      ],
    },
    {
      heading: "Getting around",
      lines: [
        "The arrow advances, the back arrow returns to the hall.",
        "The sound button turns on transition audio, which is synthesised rather than loaded.",
        "Everything honours the reduced motion setting: the page reaches every state without the camera work.",
      ],
    },
  ],
} as const;

export const LEGAL = {
  privacy: "Privacy",
  terms: "Colophon",
  copyright: `© ${EVENT.studio}`,
} as const;

export const TOPBAR_LABELS = {
  account: "Account",
  language: "Language",
  rules: "About this page",
  soundOn: "Mute sound",
  soundOff: "Enable sound",
  share: "Share the court",
  back: "Back to the hall",
} as const;
