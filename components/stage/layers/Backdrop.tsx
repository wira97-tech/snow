/* eslint-disable @next/next/no-img-element -- Both files are already encoded at
   the size and with the grading they are displayed with, and the format is
   chosen at runtime by a capability probe rather than at build time. Routing
   them through the optimiser would re-encode finished assets and buy nothing. */
import { Z } from "@/lib/layers";

/**
 * Sky and aurora.
 *
 * The only things on screen during preload, so they carry the first impression
 * on their own.
 */
export function Backdrop() {
  return (
    <>
      <div className="layer sky" style={{ zIndex: Z.sky }} aria-hidden />
      <div className="layer aurora" style={{ zIndex: Z.aurora }} aria-hidden />
    </>
  );
}

/**
 * Key visual. Two plates, and the only thing that animates is opacity.
 *
 *   kv-soft    480 x 270, pre-blurred *and* pre-graded    fades out
 *   kv-sharp   full resolution, untouched                 underneath
 *
 * Crossfading these two delivers the defocus resolve and the colour grade
 * resolve in a single opacity tween, which is what the reference does with a
 * blur uniform and a `colorCSB` uniform.
 *
 * The version before this one used four plates: a statically graded copy, an
 * ungraded copy, and two soft copies carrying complementary masks so the focus
 * could sweep directionally. It was correct and it was too much. Filters and
 * masks each force their own render surface, and a page holding a dozen
 * full-screen surfaces stops being a compositing problem and starts being a
 * GPU memory problem: on a weaker machine Chrome falls back to software and
 * the page stops answering entirely.
 *
 * Two plates, no filter, no mask. The sweep is gone; the read is not.
 */
export function KeyVisual({
  src,
  softSrc,
  alt,
}: {
  src: string | null;
  softSrc: string;
  alt: string;
}) {
  if (!src) return <div className="layer kv" style={{ zIndex: Z.keyVisual }} />;

  return (
    <div className="layer kv" style={{ zIndex: Z.keyVisual }}>
      <div className="kv-cam">
        <div className="kv-frame">
          <img
            className="kv-img kv-sharp"
            src={src}
            alt={alt}
            width={1920}
            height={1080}
            decoding="async"
            fetchPriority="high"
            draggable={false}
          />
          <img
            className="kv-img kv-soft"
            src={softSrc}
            alt=""
            width={480}
            height={270}
            aria-hidden
            decoding="async"
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Grade.
 *
 * The vignette is static: it was animated across a range too small to notice,
 * and a static gradient paints into the layer above it instead of demanding one
 * of its own. Only the two scrims and the key light are driven.
 *
 * The key light is the one thing here that belongs to the picture rather than
 * to the screen, so it is wrapped in the picture's camera and the picture's
 * frame. Repeating the `kv-cam` class is the whole mechanism: the engine
 * resolves every target with `querySelectorAll`, so the single camera track
 * drives both copies and they cannot drift apart. Everything below it is a
 * screen effect and stays in viewport space, which is correct for a vignette
 * and for scrims that exist to sit behind text.
 */
export function Grade() {
  return (
    <div className="layer" style={{ zIndex: Z.grade }} aria-hidden>
      <div className="kv-cam">
        <div className="kv-frame">
          <div className="layer spotlight" />
        </div>
      </div>
      <div className="layer vignette" />
      <div className="layer scrim-side" />
      <div className="layer scrim-bottom" />
    </div>
  );
}
