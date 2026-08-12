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

/**
 * Music.
 *
 * The hall has a theme and so does each of the six, and the filenames are their
 * names. Written out rather than derived from `name`, because these are real
 * files: a rename that breaks one should break it visibly here, not silently at
 * the point where a track fails to play.
 */
export const MUSIC = {
  hall: "/music/close-friend.mp3",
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

   `frameOn` is given the coordinates of a face **on the artwork**, measured off
   the 1920 x 1080 key visual, so each entry below reads as a fact about the
   picture rather than as a magic number.

   Those coordinates are now handed to the light unchanged, which took two
   goes to arrive at. The first version converted them into stage space to
   account for the camera. That is arithmetic in the wrong place: the light and
   the picture were in different coordinate systems, and no amount of
   converting between them fixes a system that is itself the wrong size.
   `.kv-frame` in `globals.css` has the full account. The light now hangs in the
   picture's frame under the picture's camera, so a face is simply a face.

   The clamp below is what stops the artwork exposing an edge, which is what
   frees the camera to follow at 0.34 instead of 0.22: the two people at the
   ends of the row come noticeably further into frame and the middle four never
   reach the limit.
   ------------------------------------------------------------------------- */
const CAM_FOLLOW = 0.34;
const CAM_SCALE = 1.28;

/** The pool sits a little below the face, so it covers head and shoulders. */
const LIGHT_DROP = 50;

function frameOn(faceX: number, faceY: number, hue: number, scale = CAM_SCALE): Framing {
  const limitX = 960 * (scale - 1);
  const limitY = 540 * (scale - 1);
  const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

  const lightY = faceY + LIGHT_DROP;
  const camX = clamp(-(faceX - 960) * CAM_FOLLOW, limitX);
  const camY = clamp(-(lightY - 540) * CAM_FOLLOW * 0.6, limitY);

  return {
    x: camX,
    y: camY,
    scale,
    /* Straight through. The light shares the artwork's frame and the artwork's
       camera, so it takes the same translation and the same scale for free. */
    spotX: faceX,
    spotY: lightY,
    hue,
    /* The caption goes opposite the key light. The six stand shoulder to
       shoulder across the full width of the artwork, so a fixed caption column
       would sit on top of whoever is being introduced for half the walk. It
       swaps sides at the midpoint instead. */
    flip: faceX <= 960 ? 1 : 0,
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
  /** Their theme. Fades in as the camera arrives on them. */
  track: string;
  framing: Framing;
};

/**
 * The six, left to right as they stand in the artwork.
 *
 * `frameOn` takes the centre of each face, read off the key visual at its native
 * 1920 x 1080 against a 50 pixel grid. If the artwork is ever replaced, these are
 * the only numbers that need remeasuring.
 *
 * The roles are their actual jobs, given the same heroic register as the rest of
 * the page. The lines describe the craft rather than the person: nothing here
 * claims a fact about anyone that they did not put on a business card. Rewrite
 * them freely, nothing in the layout depends on their length.
 */
export const CHAPTERS: Chapter[] = [
  {
    id: 1,
    name: "Diah",
    role: "Global Admin Conqueror",
    line: "Holds every key to the realm. Nothing is granted, revoked, or restored without passing her desk first.",
    track: "/music/diah.mp3",
    framing: frameOn(290, 405, 168),
  },
  {
    id: 2,
    name: "Muthia",
    role: "Wordpress Kingdom Dev",
    line: "Builds the halls the rest of us work in. Themes, plugins, and the migrations nobody else volunteers for.",
    track: "/music/muthia.mp3",
    framing: frameOn(487, 462, 148),
  },
  {
    id: 3,
    name: "Wira",
    role: "NextJs Admiral Dev",
    line: "Ships the front line. Routes, renders and builds, out the door on the day they were promised.",
    track: "/music/wira.mp3",
    framing: frameOn(752, 315, 196),
  },
  {
    id: 4,
    name: "Bayu",
    role: "Graphic Kingdom Designer",
    line: "Decides what the realm looks like. Every mark and every colour settled before anyone thinks to argue.",
    track: "/music/bayu.mp3",
    framing: frameOn(1075, 220, 262),
  },
  {
    id: 5,
    name: "Aziz",
    role: "SEO Saint Expertator",
    line: "Reads the index the way others read weather. He knows where a page will land before it ships.",
    track: "/music/aziz.mp3",
    framing: frameOn(1410, 340, 292),
  },
  {
    id: 6,
    name: "Panji",
    role: "Writer Destiny Content",
    line: "Puts the words in. Every line the realm says out loud went through his hands on the way there.",
    track: "/music/panji.mp3",
    framing: frameOn(1720, 495, 218),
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
        "Everyone has their own theme, and it changes hands as the camera moves.",
        "Sound is on from the first click. The speaker in the top bar mutes it, music and transitions together.",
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
