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

  /* One track per target and property. Two tracks writing the same property
     produce overlapping tweens and the winner is whichever GSAP renders last,
     which is a silent, layout-shaped bug: the loading bar once refused to leave
     and sat on top of the slogan replacing it. Caught here in development
     rather than in a screenshot. */
  if (process.env.NODE_ENV !== "production") {
    const seen = new Set<string>();
    for (const track of clip.tracks) {
      const key = `${track.target}::${track.prop}`;
      if (seen.has(key)) {
        console.warn(
          `[clip:${clip.name}] two tracks write ${track.prop} on ${track.target}. ` +
            `Merge them into one track with hold segments.`,
        );
      }
      seen.add(key);
    }
  }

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
    const v = (n: number) => (unit ? `${n}${unit}` : n);

    /* One tween per track, expressed as keyframes.
     *
     * The segments used to become one `fromTo` each, which looks equivalent and
     * is not: several tweens then own the same property of the same element,
     * and at any playhead past all of them GSAP re-applies every end value in
     * an order that is its business rather than ours. The loading bar's "fade
     * out" lost to its own earlier "fade in" and the bar never left the screen.
     *
     * Gaps between segments become holds, and a discontinuity between one
     * segment's `to` and the next one's `from` becomes a zero-duration step, so
     * the authored data still reads exactly as written. */
    const segments = [...track.segments].sort((a, b) => a.start - b.start);
    const keyframes: Record<string, unknown>[] = [
      { [track.prop]: v(segments[0].from), duration: 0 },
    ];

    let cursor = segments[0].start;
    let current = segments[0].from;

    for (const seg of segments) {
      if (seg.start > cursor) {
        keyframes.push({ [track.prop]: v(current), duration: (seg.start - cursor) / FPS });
      }
      if (seg.from !== current) {
        keyframes.push({ [track.prop]: v(seg.from), duration: 0 });
      }
      keyframes.push({
        [track.prop]: v(seg.to),
        duration: Math.max((seg.end - seg.start) / FPS, 1 / FPS),
        ease: resolveEase(seg.ease),
      });
      cursor = seg.end;
      current = seg.to;
    }

    tl.to(
      target,
      {
        keyframes,
        immediateRender: false,
        /* GSAP defers a tween's first render to the end of the tick. Good
           default, wrong here: a seek has to land its values synchronously or a
           parked frame renders as the state before it. */
        lazy: false,
        overwrite: false,
      },
      (track.at + segments[0].start) / FPS,
    );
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
    /* Arrive at the start of the window before anything is allowed to fire.
       A window that opens at frame 130 has to travel over frames 0 to 129 to
       get there, and every cue on the way fires unless the jump is silenced.
       The loading clip chimes at frame 60, which is how this was found: the
       exit range rang the bell it had already rung on the way in. */
    tl.seek(from / FPS, true);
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
  /* Silent, for the same reason. Landing on a frame is not a performance of
     everything before it, and the reduced-motion path lands on every frame it
     is ever asked for. */
  tl.seek(frame / FPS, true);
}
