import type { Framing } from "@/components/stage/engine/clips";

/**
 * All copy and all authored framings live here.
 *
 * The reference pulls every string and every localised image out of a CMS
 * (`fastcdn.hoyoverse.com/mi18n/...`) so the page ships with no hardcoded text.
 * This module is the same idea at project scale: nothing below is written into
 * a component, which is what makes the layout survive a copy rewrite.
 */

export const EVENT = {
  wordmark: ["Winter", "Court"],
  wordmarkTail: "Awaits",
  seoTitle: "The Winter Court Awaits",
  seoDescription:
    "Six of the court, one open gate. Reserve your place before the aurora turns.",
  studio: "Lanternfall Studio",
  /** The gate opens on this date. Rendered as a live day count on the client. */
  opensAt: "2026-09-19T00:00:00Z",
} as const;

export const LOADING_COPY = {
  slogan: "Six of the court. One open gate.",
  detail: "Walk the audience to earn up to Aurora Shards ×80.",
  enter: "Enter the hall",
  preparing: "Preparing the hall",
} as const;

export const INDEX_COPY = {
  kicker: "An audience is called",
  lead: "The gate opens when the aurora turns. Until then the court is receiving.",
  primary: "Begin the audience",
  secondary: "Reserve a place",
  consent:
    "Tick this box to agree to the processing of your event activity for analytics.",
  consentWarning: "Agree to the analytics notice before entering.",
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
    /* The caption goes opposite the key light. The six of the court are stood
       shoulder to shoulder across the full width of the artwork, so a fixed
       caption column would sit on top of whoever is being introduced for half
       the audience. It swaps sides at the midpoint instead. */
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
  skip: "Skip the audience",
  advance: "Next",
  finish: "Close the audience",
  counter: (n: number, total: number) => `${n} of ${total}`,
} as const;

export const RESERVE_COPY = {
  title: "Reserve your place",
  lead: "Reserve before the gate opens and the courier bag arrives with you.",
  countdown: (days: number) =>
    days > 1 ? `${days} days until the gate opens` : days === 1 ? "One day until the gate opens" : "The gate is open",
  /* One label per intent. This string is also the index scene's secondary CTA
     and the label the top bar announces, so the action reads as one action. */
  cta: "Reserve a place",
  ctaDone: "Place reserved",
  share: "Invite a companion",
  note: "Rewards are delivered to the courier bag within 48 hours of the gate opening.",
} as const;

export const REWARDS = [
  { name: "Aurora Shards", qty: "×80", note: "Court currency" },
  { name: "Frostglass Sigil", qty: "×3", note: "Seals a summons" },
  { name: "Courier Rations", qty: "×10", note: "Three days on the ice road" },
] as const;

export const RULES = {
  title: "Event details",
  body: [
    {
      heading: "Duration",
      lines: [
        "Reservations: 7 August 2026, 10:00 to 19 September 2026, 03:59 (server time).",
        "The audience stays open for the full window and can be replayed.",
      ],
    },
    {
      heading: "How it works",
      lines: [
        "Walk the audience to meet all six of the court.",
        "Reserving a place unlocks the full reward set, delivered when the gate opens.",
        "Inviting a companion adds one Frostglass Sigil for both of you, once per account.",
      ],
    },
    {
      heading: "Notes",
      lines: [
        "One reservation per account. Reservations cannot be transferred.",
        "Rewards land in the courier bag within 48 hours of the gate opening.",
        `${EVENT.studio} may adjust the reward table if an issue affects delivery.`,
      ],
    },
  ],
} as const;

export const LEGAL = {
  privacy: "Privacy Policy",
  terms: "Terms of Service",
  copyright: `© ${EVENT.studio}`,
} as const;

export const TOPBAR_LABELS = {
  account: "Account",
  language: "Language",
  rules: "Event details",
  soundOn: "Mute sound",
  soundOff: "Enable sound",
  share: "Invite a companion",
  back: "Back to the hall",
} as const;
