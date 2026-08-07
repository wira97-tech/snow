/* eslint-disable @next/next/no-img-element -- Both files are already encoded at
   the size they are displayed at, the format is chosen at runtime by a
   capability probe rather than at build time, and these layers need raw control
   of their own filters and masks. Routing them through the optimiser would
   re-encode finished assets and buy nothing. */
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

type ImgProps = { src: string; className: string; eager?: boolean };

function Plate({ src, className, eager }: ImgProps) {
  return (
    <img
      className={`kv-img ${className}`}
      src={src}
      alt=""
      aria-hidden
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      draggable={false}
    />
  );
}

/**
 * Key visual.
 *
 * Four plates of the same artwork, stacked, and the only thing that ever
 * animates is their opacity:
 *
 *   graded   sharp, static grade filter        always on, the floor
 *   plain    sharp, no filter                  fades in  -> grade resolves
 *   soft-a   pre-blurred, masked left          fades out -\ focus resolves
 *   soft-b   pre-blurred, masked right         fades out -/ left to right
 *
 * The obvious way to write this is one plate with `filter` and `mask-image`
 * animated. That version re-rasterised two million pixels on every frame of a
 * four second shot and stuttered on anything without a generous GPU. Every
 * raster here is produced once and then only composited.
 *
 * The soft plates are a 480 x 270 bitmap the GPU upscales. There is no
 * `filter: blur()` anywhere in this project.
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
        <img
          className="kv-img kv-graded"
          src={src}
          alt={alt}
          width={1920}
          height={1080}
          decoding="async"
          fetchPriority="high"
          draggable={false}
        />
        <Plate src={src} className="kv-plain" />
        <Plate src={softSrc} className="kv-soft kv-soft-a" />
        <Plate src={softSrc} className="kv-soft kv-soft-b" />
      </div>
    </div>
  );
}

/**
 * Grade.
 *
 * The key light is an oversized plate with a hole in it, moved by transform.
 * Animating the position of a radial gradient repaints the layer; translating
 * one that is already rasterised does not.
 */
export function Grade() {
  return (
    <div className="layer" style={{ zIndex: Z.grade }} aria-hidden>
      <div className="spotlight" />
      <div className="layer vignette" />
      <div className="layer scrim-a" />
      <div className="layer scrim-b" />
      <div className="layer scrim-bottom" />
    </div>
  );
}
