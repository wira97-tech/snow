import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { FPS, type Clip, type CueName, type Range } from "./types";

gsap.registerPlugin(CustomEase);

/* ---------------------------------------------------------------------------
   `cubic(a,b,c,d)` -> a real CustomEase. These curves come straight out of the
   reference's timeline JSON, so the motion matches the authored graph rather
   than the nearest CSS preset.
   ------------------------------------------------------------------------- */
const easeCache = new Map<string, string>();

function resolveEase(id?: string): string {
  if (!id) return "none";
  const match = /^cubic\(([^)]+)\)$/.exec(id);
  if (!match) return id;

  const cached = easeCache.get(id);
  if (cached) return cached;

  const points = match[1].split(",").map((n) => n.trim());
  const name = `ce_${points.join("_").replace(/[^0-9_]/g, "")}`;
  CustomEase.create(name, `M0,0 C${points[0]},${points[1]} ${points[2]},${points[3]} 1,1`);
  easeCache.set(id, name);
  return name;
}

/* ---------------------------------------------------------------------------
   Clip -> GSAP timeline.

   Targets are resolved against the DOM as it is right now, which is why
   timelines are built per play rather than once at mount: scenes come and go,
   and a selector captured at mount would be pointing at a detached node by the
   time it mattered. Building a few dozen tweens costs well under a millisecond.

   `immediateRender: false` matters. Without it GSAP applies the last registered
   `from` value the moment the timeline is built, and the stage flashes whatever
   track happens to be declared last.
   ------------------------------------------------------------------------- */
export function buildTimeline(
  clip: Clip,
  root: HTMLElement,
  onCue?: (cue: CueName) => void,
): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, smoothChildTiming: true });

  for (const track of clip.tracks) {
    const target =
      track.target === "root"
        ? [root]
        : Array.from(root.querySelectorAll<HTMLElement>(track.target));
    /* A scene that is not mounted simply has no tracks this pass. A selector
       may match several elements, which is how the chapter caption and its
       three controls fade as one. */
    if (!target.length) continue;

    const unit = track.unit ?? "";
    for (const seg of track.segments) {
      const duration = Math.max((seg.end - seg.start) / FPS, 1 / FPS);
      tl.fromTo(
        target,
        { [track.prop]: unit ? `${seg.from}${unit}` : seg.from },
        {
          [track.prop]: unit ? `${seg.to}${unit}` : seg.to,
          duration,
          ease: resolveEase(seg.ease),
          immediateRender: false,
          /* GSAP defers a tween's first render to the end of the tick. Good
             default, wrong here: a seek has to land its values synchronously or
             a parked frame renders as the state before it. */
          lazy: false,
          overwrite: false,
        },
        (track.at + seg.start) / FPS,
      );
    }
  }

  if (onCue) {
    for (const cue of clip.cues ?? []) {
      tl.call(() => onCue(cue.fire), undefined, cue.frame / FPS);
    }
  }

  return tl;
}

/* ---------------------------------------------------------------------------
   The scrub.

   This is the mechanic the reference is built on. A clip is authored once as a
   continuous shot; a transition is a *window* into it. `transitionIn` and
   `transitionOut` are the same 171 frames viewed through two different ranges,
   which is why the exit is a free, exact mirror of the entrance.
   ------------------------------------------------------------------------- */
export function playRange(
  tl: gsap.core.Timeline,
  [from, to]: Range,
  opts: { instant?: boolean } = {},
): Promise<void> {
  gsap.killTweensOf(tl);

  /* Reduced motion lands on the end frame and returns immediately. Not "a very
     short tween": a reduced-motion user should not be made to wait a tick per
     transition on a page that is mostly transitions. */
  if (opts.instant) {
    seekFrame(tl, to);
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    tl.pause();
    tl.tweenFromTo(from / FPS, to / FPS, {
      ease: "none",
      onComplete: resolve,
      onInterrupt: resolve,
    });
  });
}

/** Park a timeline on an exact frame, synchronously. */
export function seekFrame(tl: gsap.core.Timeline, frame: number) {
  gsap.killTweensOf(tl);
  tl.pause();
  tl.seek(frame / FPS, false);
}
