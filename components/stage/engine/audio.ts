import type { CueName } from "./types";

/**
 * Sound.
 *
 * Two things live here. Short transition cues, synthesised so they cost nothing
 * to ship, and one real track that carries the entrance.
 *
 * Everything is routed through one bus, so the top bar's mute reaches all of it.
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

/* The entrance track, streamed rather than decoded whole. It is 4.5 MB, which
   is nine times the rest of the page, and `<audio>` starts playing while the
   rest is still arriving. Routing it through WebAudio is what makes the filter
   sweep possible. */
let el: HTMLAudioElement | null = null;
let trackGain: GainNode | null = null;
let lowpass: BiquadFilterNode | null = null;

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

  /** Start buffering while the visitor is still reading the title. */
  prime(src: string) {
    if (typeof window === "undefined" || el) return;
    el = new Audio(src);
    el.loop = true;
    el.preload = "auto";
    el.crossOrigin = "anonymous";
    el.load();
  },

  /**
   * The entrance. Begins muffled, as though the hall is still shut.
   *
   * Called from the click, which is what lets it play at all: browsers gate
   * audio on a gesture, and this is the only gesture the page has had.
   */
  enter() {
    armed = true;
    const ac = ensure();
    if (!ac || !bus || !el) return;

    if (!trackGain) {
      lowpass = ac.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = CLOSED_HZ;
      lowpass.Q.value = 0.7;

      trackGain = ac.createGain();
      trackGain.gain.value = 0.0001;

      ac.createMediaElementSource(el).connect(lowpass).connect(trackGain).connect(bus);
    }

    lowpass!.frequency.cancelScheduledValues(ac.currentTime);
    lowpass!.frequency.setValueAtTime(CLOSED_HZ, ac.currentTime);
    trackGain.gain.cancelScheduledValues(ac.currentTime);
    trackGain.gain.setValueAtTime(0.0001, ac.currentTime);
    trackGain.gain.exponentialRampToValueAtTime(TRACK_LEVEL * 0.5, ac.currentTime + 0.9);

    el.currentTime = 0;
    void el.play().catch(() => {});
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

    /* Take the track down with everything else. A hole with the music still
       playing through it is not a hole. */
    if (trackGain) {
      const at = ac.currentTime + seconds - HOLE;
      trackGain.gain.exponentialRampToValueAtTime(TRACK_LEVEL * 0.1, at);
    }
  },

  /**
   * The doors open. Called as the fill clears and the artwork is revealed, so
   * the track resolves on exactly the frame the image does.
   */
  open(seconds = 1.6) {
    const ac = ensure();
    if (!ac || !bus || !trackGain || !lowpass) return;
    const now = ac.currentTime;

    impact(ac, bus);

    lowpass.frequency.cancelScheduledValues(now);
    lowpass.frequency.setValueAtTime(lowpass.frequency.value, now);
    lowpass.frequency.exponentialRampToValueAtTime(OPEN_HZ, now + seconds);

    /* Overshoot, then settle. Arriving straight at the running level sounds
       like a fade that finished; going past it and easing back sounds like
       something opened. */
    trackGain.gain.cancelScheduledValues(now);
    trackGain.gain.setValueAtTime(Math.max(trackGain.gain.value, 0.0001), now);
    trackGain.gain.exponentialRampToValueAtTime(TRACK_LEVEL * 1.18, now + seconds * 0.4);
    trackGain.gain.exponentialRampToValueAtTime(TRACK_LEVEL, now + seconds);
  },

  /**
   * A dip under a wipe, recovering by the time the next scene has landed.
   *
   * Every transition after the entrance passes through the same speed-line cut.
   * Ducking the track under it costs nothing and stops the wipe sounding like
   * it happened on top of the music instead of to it.
   */
  duck(seconds: number) {
    const ac = ensure();
    if (!ac || !trackGain || !lowpass) return;
    const now = ac.currentTime;
    const down = Math.min(0.16, seconds * 0.2);

    lowpass.frequency.cancelScheduledValues(now);
    lowpass.frequency.setValueAtTime(lowpass.frequency.value, now);
    lowpass.frequency.exponentialRampToValueAtTime(CLOSED_HZ * 2.6, now + down);
    lowpass.frequency.exponentialRampToValueAtTime(OPEN_HZ, now + seconds);

    trackGain.gain.cancelScheduledValues(now);
    trackGain.gain.setValueAtTime(Math.max(trackGain.gain.value, 0.0001), now);
    trackGain.gain.exponentialRampToValueAtTime(TRACK_LEVEL * 0.4, now + down);
    trackGain.gain.exponentialRampToValueAtTime(TRACK_LEVEL, now + seconds);
  },
};
