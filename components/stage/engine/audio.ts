import type { CueName } from "./types";

/**
 * Transition audio, synthesised.
 *
 * The reference ships 21 mp3 files and triggers them from the Vue layer with
 * `setTimeout` offsets. There are no audio assets here, so the cues are built
 * with WebAudio instead: zero bytes over the wire, and the toggle in the top bar
 * controls something real rather than sitting there as decoration.
 *
 * Off by default. Browsers block audio before a gesture anyway, and a page that
 * starts making noise on load is hostile.
 */

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let enabled = false;

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    bus = ctx.createGain();
    bus.gain.value = 0.42;
    bus.connect(ctx.destination);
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
  gain.gain.exponentialRampToValueAtTime(0.55, ac.currentTime + 0.12);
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
    gain.gain.exponentialRampToValueAtTime(0.16 / (i + 1), at + 0.02);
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
  gain.gain.exponentialRampToValueAtTime(0.5, ac.currentTime + 0.015);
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
  gain.gain.setValueAtTime(0.3, ac.currentTime);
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

export const audio = {
  get enabled() {
    return enabled;
  },
  setEnabled(next: boolean) {
    enabled = next;
    if (next) ensure();
  },
  play(cue: CueName) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac || !bus) return;
    voices[cue](ac, bus);
  },
};
