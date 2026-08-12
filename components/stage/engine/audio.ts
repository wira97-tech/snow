import type { CueName } from "./types";

/**
 * Sound.
 *
 * Two things live here. Short transition cues, synthesised so they cost nothing
 * to ship, and a set of real tracks: one for the hall and one for each of the
 * six, swapped as the audience walks.
 *
 * The signal path has one knob per job, which is the only reason a crossfade
 * and a duck and the entrance sweep can all be in flight without fighting:
 *
 *     <audio> -> source -> trackGain -> musicLowpass -> musicBus -> bus -> limiter
 *                          ~~~~~~~~~     ~~~~~~~~~~~~   ~~~~~~~~    ~~~
 *                          crossfade     the door       music       mute
 *                          only          and the duck   level       reaches all
 *
 * Cues bypass the music chain and join at `bus`, so they always sit on top.
 * Nothing plays before a click: the entrance is the gesture that unlocks the
 * audio context, which is both the browser's rule and the polite behaviour.
 */

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let enabled = true;

/**
 * Nothing exists until the entrance click.
 *
 * A cue asked to play before then cannot be heard: the browser suspends any
 * context built without a gesture, and a suspended context does not advance
 * its clock. What it does instead is worse than silence. It accepts the
 * schedule, freezes at zero, and then resumes hours of stage time later with
 * every ramp already in the past. The loading beat chimes at frame 60, which is
 * before the only gesture the page has, so it was doing exactly that.
 */
let armed = false;

/* Tracks are streamed rather than decoded whole. Together they are twelve
   megabytes, twenty times the rest of the page, and an `<audio>` element starts
   playing while the rest is still arriving. Routing them through WebAudio is
   what makes the filter sweep and the crossfades possible.

   One entry per file, created on first `prime` and kept: a MediaElementSource
   can only be built once per element, so the cache is a requirement rather than
   an optimisation. */
type Track = { el: HTMLAudioElement; gain: GainNode; wired: boolean };
const tracks = new Map<string, Track>();
let playing: string | null = null;

let musicLowpass: BiquadFilterNode | null = null;
let musicBus: GainNode | null = null;

const TRACK_LEVEL = 0.62;
/* Muffled enough to read as "behind the door", not so muffled it disappears. */
const CLOSED_HZ = 340;
const OPEN_HZ = 20000;
/** The pause before the reveal. One breath: long enough to notice, too short to read as a fault. */
const HOLE = 0.15;

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();

    bus = ctx.createGain();
    bus.gain.value = enabled ? 1 : 0;

    /* The entrance deliberately stacks a track, a riser and an impact on the
       same beat, which sums past full scale. Without this the peak clips into
       a crackle at the exact moment it is supposed to sound biggest. */
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.22;

    bus.connect(limiter).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(ac: AudioContext, seconds: number) {
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Wind-tunnel sweep for the cut wipe. */
function whoosh(ac: AudioContext, target: GainNode) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, 1.1);

  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.1;
  filter.frequency.setValueAtTime(240, ac.currentTime);
  filter.frequency.exponentialRampToValueAtTime(3200, ac.currentTime + 0.34);
  filter.frequency.exponentialRampToValueAtTime(180, ac.currentTime + 0.95);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.45, ac.currentTime + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.0);

  src.connect(filter).connect(gain).connect(target);
  src.start();
  src.stop(ac.currentTime + 1.1);
}

/** Glass partials for arrivals. */
function chime(ac: AudioContext, target: GainNode) {
  [1174.66, 1567.98, 2349.32].forEach((freq, i) => {
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    const gain = ac.createGain();
    const at = ac.currentTime + i * 0.035;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.13 / (i + 1), at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.5);

    osc.connect(gain).connect(target);
    osc.start(at);
    osc.stop(at + 1.6);
  });
}

/** Low impact for scene commits. */
function thud(ac: AudioContext, target: GainNode) {
  const osc = ac.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(120, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(38, ac.currentTime + 0.4);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.42, ac.currentTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.55);

  osc.connect(gain).connect(target);
  osc.start();
  osc.stop(ac.currentTime + 0.6);
}

/** Paper-thin tick for chapter advances. */
function page(ac: AudioContext, target: GainNode) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, 0.18);

  const filter = ac.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 2400;

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.24, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.17);

  src.connect(filter).connect(gain).connect(target);
  src.start();
  src.stop(ac.currentTime + 0.18);
}

const voices: Record<CueName, (ac: AudioContext, target: GainNode) => void> = {
  whoosh,
  chime,
  thud,
  page,
};

/* ---------------------------------------------------------------------------
   The music chain.
   ------------------------------------------------------------------------- */

/** The shared half of the chain: the door, and the music level under the cues. */
function music(ac: AudioContext): GainNode | null {
  if (!bus) return null;
  if (!musicLowpass) {
    musicLowpass = ac.createBiquadFilter();
    musicLowpass.type = "lowpass";
    musicLowpass.frequency.value = CLOSED_HZ;
    musicLowpass.Q.value = 0.7;

    musicBus = ac.createGain();
    musicBus.gain.value = 0.0001;

    musicLowpass.connect(musicBus).connect(bus);
  }
  return musicBus;
}

function track(src: string): Track | null {
  let t = tracks.get(src);
  if (!t) {
    if (typeof window === "undefined") return null;
    const el = new Audio(src);
    el.loop = true;
    el.preload = "auto";
    el.load();
    t = { el, gain: null as unknown as GainNode, wired: false };
    tracks.set(src, t);
  }

  /* Wiring needs a context, which needs a gesture, so it happens on first play
     rather than on prime. Priming before the click is still worth doing: the
     bytes are the slow part and they do not need permission. */
  const ac = ctx;
  if (ac && !t.wired) {
    t.gain = ac.createGain();
    t.gain.gain.value = 0.0001;
    const out = music(ac);
    if (!out || !musicLowpass) return t;
    ac.createMediaElementSource(t.el).connect(t.gain).connect(musicLowpass);
    t.wired = true;
  }
  return t;
}

/**
 * Bring a track up, and take whatever was playing down.
 *
 * `out` and `hold` and `into` are the shape of the swap, in seconds. The
 * outgoing track leaves over `out`; the incoming one arrives over `into`,
 * starting `hold` after the call. The door closes and reopens across the whole
 * span, so the swap reads as one gesture rather than two faders.
 */
function fadeTo(
  ac: AudioContext,
  src: string,
  { out, hold, into }: { out: number; hold: number; into: number },
) {
  const now = ac.currentTime;
  const t = track(src);
  if (!t || !t.wired || !musicLowpass) return;

  const leaving = playing && playing !== src ? tracks.get(playing) : null;
  if (leaving?.wired) {
    leaving.gain.gain.cancelScheduledValues(now);
    leaving.gain.gain.setValueAtTime(Math.max(leaving.gain.gain.value, 0.0001), now);
    leaving.gain.gain.exponentialRampToValueAtTime(0.0001, now + out);
    /* Stopped once it is inaudible, and rewound. Each of the six gets their
       theme from the top every time they are introduced, which is the whole
       reason they have one. */
    const el = leaving.el;
    window.setTimeout(
      () => {
        el.pause();
        el.currentTime = 0;
      },
      (out + 0.08) * 1000,
    );
  }

  /* Through the middle the door half closes, so the two tracks are never both
     wide open at once. This is the rack focus: the frame goes soft at frame 26
     of the move and resolves by frame 84, and the music does the same. */
  musicLowpass.frequency.cancelScheduledValues(now);
  musicLowpass.frequency.setValueAtTime(Math.max(musicLowpass.frequency.value, 40), now);
  musicLowpass.frequency.exponentialRampToValueAtTime(760, now + hold);
  musicLowpass.frequency.exponentialRampToValueAtTime(OPEN_HZ, now + hold + into);

  /* Swapping to whatever is already playing is a real case: the back arrow
     returns to the hall from the hall. Starting that from silence would punch a
     hole in a track nobody asked to interrupt, so it holds its level and lets
     the door dip carry the transition on its own. */
  const from = playing === src ? Math.max(t.gain.gain.value, 0.0001) : 0.0001;
  t.gain.gain.cancelScheduledValues(now);
  t.gain.gain.setValueAtTime(from, now);
  t.gain.gain.setValueAtTime(from, now + hold);
  t.gain.gain.exponentialRampToValueAtTime(1, now + hold + into);

  if (playing !== src) {
    t.el.currentTime = 0;
    void t.el.play().catch(() => {});
  }
  playing = src;
}

/* ---------------------------------------------------------------------------
   The entrance.

   Between the click and the artwork there are 68 frames of choreography: the
   title retiring, the wipe, and the eight frames the index clip holds its fill
   opaque. That is 2.3 seconds of nothing to look at, which is exactly the
   length of a climb.

   The climb is three parts, and the third is the one that matters. A riser
   fills the wipe, then everything ducks into a hole about a breath wide, and
   the reveal lands in the silence the hole leaves behind. Skip the hole and the
   opening is merely loud; keep it and the room drops out from under the
   listener first.
   ------------------------------------------------------------------------- */

/** Noise and a rising pair of tones, climbing for as long as the wipe lasts. */
function riser(ac: AudioContext, target: GainNode, seconds: number) {
  const now = ac.currentTime;
  const peak = now + seconds - HOLE;

  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, seconds + 0.3);

  const band = ac.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 2.6;
  band.frequency.setValueAtTime(190, now);
  band.frequency.exponentialRampToValueAtTime(5400, peak);

  const air = ac.createGain();
  air.gain.setValueAtTime(0.0001, now);
  air.gain.exponentialRampToValueAtTime(0.2, peak);
  /* The hole. */
  air.gain.exponentialRampToValueAtTime(0.0001, peak + HOLE * 0.8);

  src.connect(band).connect(air).connect(target);
  src.start(now);
  src.stop(now + seconds + 0.2);

  /* Two tones a beat apart, climbing an octave and a half. Detuned against
     each other so the pair beats slightly, which is what makes it feel like
     something is being wound up rather than simply played. */
  [0, 3].forEach((cents, i) => {
    const osc = ac.createOscillator();
    osc.type = "sawtooth";
    osc.detune.value = cents;
    osc.frequency.setValueAtTime(72, now);
    osc.frequency.exponentialRampToValueAtTime(210, peak);

    const tame = ac.createBiquadFilter();
    tame.type = "lowpass";
    tame.frequency.setValueAtTime(320, now);
    tame.frequency.exponentialRampToValueAtTime(2600, peak);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.1 / (i + 1), peak);
    gain.gain.exponentialRampToValueAtTime(0.0001, peak + HOLE * 0.8);

    osc.connect(tame).connect(gain).connect(target);
    osc.start(now);
    osc.stop(now + seconds + 0.2);
  });
}

/** The reveal. A sub falling out from under a short bright crack. */
function impact(ac: AudioContext, target: GainNode) {
  const now = ac.currentTime;

  const sub = ac.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(210, now);
  sub.frequency.exponentialRampToValueAtTime(31, now + 0.85);

  const subGain = ac.createGain();
  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.exponentialRampToValueAtTime(0.72, now + 0.012);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

  sub.connect(subGain).connect(target);
  sub.start(now);
  sub.stop(now + 1.15);

  const crack = ac.createBufferSource();
  crack.buffer = noiseBuffer(ac, 0.3);

  const bright = ac.createBiquadFilter();
  bright.type = "highpass";
  bright.frequency.setValueAtTime(1200, now);
  bright.frequency.exponentialRampToValueAtTime(320, now + 0.28);

  const crackGain = ac.createGain();
  crackGain.gain.setValueAtTime(0.34, now);
  crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);

  crack.connect(bright).connect(crackGain).connect(target);
  crack.start(now);
  crack.stop(now + 0.3);
}

export const audio = {
  get enabled() {
    return enabled;
  },

  setEnabled(next: boolean) {
    enabled = next;
    /* Deliberately does not build a context. Muting before entering is a
       preference, not a reason to open an audio device. */
    if (ctx && bus) {
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(next ? 1 : 0, ctx.currentTime, 0.08);
    }
  },

  play(cue: CueName) {
    if (!enabled || !armed) return;
    const ac = ensure();
    if (!ac || !bus) return;
    voices[cue](ac, bus);
  },

  /**
   * Start buffering, without needing a gesture.
   *
   * Fetching is the slow part and it does not need permission, so every track
   * is primed a step before it is wanted: the hall behind the title beat, the
   * first of the six while the index is being read, and each subsequent one
   * while the previous person is on screen. About a megabyte of lead, taken
   * during seconds nobody is waiting.
   */
  prime(src: string) {
    track(src);
  },

  /**
   * The entrance. Begins muffled, as though the hall is still shut.
   *
   * Called from the click, which is what lets it play at all: browsers gate
   * audio on a gesture, and this is the only gesture the page has had.
   */
  enter(src: string) {
    armed = true;
    const ac = ensure();
    if (!ac || !bus) return;
    const out = music(ac);
    const t = track(src);
    if (!out || !t?.wired || !musicLowpass) return;

    musicLowpass.frequency.cancelScheduledValues(ac.currentTime);
    musicLowpass.frequency.setValueAtTime(CLOSED_HZ, ac.currentTime);

    t.gain.gain.cancelScheduledValues(ac.currentTime);
    t.gain.gain.setValueAtTime(1, ac.currentTime);

    out.gain.cancelScheduledValues(ac.currentTime);
    out.gain.setValueAtTime(0.0001, ac.currentTime);
    out.gain.exponentialRampToValueAtTime(TRACK_LEVEL * 0.5, ac.currentTime + 0.9);

    t.el.currentTime = 0;
    void t.el.play().catch(() => {});
    playing = src;
  },

  /**
   * Change whose theme is playing.
   *
   * The six have a track each, and the walk between them is a rack focus: the
   * frame goes soft at frame 26 of the hundred frame move and resolves by frame
   * 84. The music is written to those same frames, so the outgoing theme leaves
   * into the blur and the incoming one arrives as the picture comes back. It is
   * one gesture, not two faders.
   */
  swap(src: string, shape: { out: number; hold: number; into: number }) {
    if (!armed) return;
    const ac = ensure();
    if (!ac) return;
    music(ac);
    fadeTo(ac, src, shape);
  },

  /**
   * The climb into the reveal, started on the same click as `enter`.
   *
   * `seconds` is how long the choreography takes to get from the click to the
   * first visible frame of the artwork. It is a prediction, and a slow machine
   * will miss it: that is survivable in both directions, because a late reveal
   * only widens the hole, and an early one is cancelled outright by `open`.
   */
  brace(seconds: number) {
    if (!enabled || !armed) return;
    const ac = ensure();
    if (!ac || !bus) return;

    riser(ac, bus, seconds);

    /* Take the music down with everything else. A hole with the track still
       playing through it is not a hole. */
    if (musicBus) {
      const at = ac.currentTime + seconds - HOLE;
      musicBus.gain.exponentialRampToValueAtTime(TRACK_LEVEL * 0.1, at);
    }
  },

  /**
   * The doors open. Called as the fill clears and the artwork is revealed, so
   * the track resolves on exactly the frame the image does.
   */
  open(seconds = 1.6) {
    const ac = ensure();
    if (!ac || !bus || !musicBus || !musicLowpass) return;
    const now = ac.currentTime;

    impact(ac, bus);

    musicLowpass.frequency.cancelScheduledValues(now);
    musicLowpass.frequency.setValueAtTime(musicLowpass.frequency.value, now);
    musicLowpass.frequency.exponentialRampToValueAtTime(OPEN_HZ, now + seconds);

    /* Overshoot, then settle. Arriving straight at the running level sounds
       like a fade that finished; going past it and easing back sounds like
       something opened. */
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setValueAtTime(Math.max(musicBus.gain.value, 0.0001), now);
    musicBus.gain.exponentialRampToValueAtTime(TRACK_LEVEL * 1.18, now + seconds * 0.4);
    musicBus.gain.exponentialRampToValueAtTime(TRACK_LEVEL, now + seconds);
  },

};
