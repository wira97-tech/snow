import { Z } from "@/lib/layers";

/**
 * Sky and aurora.
 *
 * These are the only things on screen during preload, so they carry the first
 * impression on their own. Both read scene-graph variables and own no timing.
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
 * Key visual.
 *
 * Two copies of the same bitmap: one sharp, one permanently blurred. The
 * transition animates a mask over the blurred copy rather than a blur radius,
 * which is what makes a four second rack focus affordable in a browser.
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
  return (
    <div className="layer kv" style={{ zIndex: Z.keyVisual }}>
      <div className="kv-cam">
        {src ? (
          /* Plain <img> rather than next/image, deliberately. Both files are
             already encoded at exactly the size they are displayed at, the
             format is chosen at runtime by a capability probe rather than at
             build time, and the layer needs raw control of its own mask and
             transform. Routing them through the optimiser would re-encode
             finished assets and buy nothing. */
          /* eslint-disable @next/next/no-img-element */
          <>
            <img
              className="kv-img"
              src={src}
              alt={alt}
              width={1920}
              height={1080}
              decoding="async"
              fetchPriority="high"
              draggable={false}
            />
            {/* The defocused copy. 480 x 270, upscaled by the GPU. */}
            <img
              className="kv-img kv-blur"
              src={softSrc}
              alt=""
              width={480}
              height={270}
              aria-hidden
              decoding="async"
              draggable={false}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Vignette, the travelling key light, and the scrims the copy sits on. */
export function Grade() {
  return (
    <div className="layer" style={{ zIndex: Z.grade }} aria-hidden>
      <div className="layer spotlight" />
      <div className="layer vignette" />
      <div className="layer scrim-left" />
      <div className="layer scrim-bottom" />
    </div>
  );
}
