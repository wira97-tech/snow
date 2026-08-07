/**
 * Real preloading.
 *
 * The reference pulls 59 MB across 192 requests behind its loading screen, and
 * the bar is meaningful because it tracks actual bytes. So does this one: the
 * key visual is streamed with `fetch` so the reader can count bytes, then the
 * `<img>` that renders it hits the same URL and is served from cache.
 *
 * The bar is never faked. It is smoothed on the way to the real number, which
 * is a different thing.
 */

const AVIF_PROBE =
  "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAABEaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=";

export function supportsAvif(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.width > 0);
    img.onerror = () => resolve(false);
    img.src = AVIF_PROBE;
  });
}

export async function pickKeyVisual(): Promise<string> {
  return (await supportsAvif()) ? "/kv/hero.avif" : "/kv/hero.webp";
}

type Progress = (ratio: number) => void;

async function streamBytes(url: string, onProgress: Progress): Promise<void> {
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok || !res.body) {
    onProgress(1);
    return;
  }

  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  let received = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value?.length ?? 0;
    // Without content-length there is nothing honest to report, so hold at the
    // step boundary and let the completion tick move the bar.
    onProgress(total ? Math.min(received / total, 1) : 0);
  }
  onProgress(1);
}

async function fontsReady(onProgress: Progress): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) {
    onProgress(1);
    return;
  }
  await document.fonts.ready;
  onProgress(1);
}

/**
 * Runs the manifest and reports 0..1 across all steps, weighted by size so the
 * 288 KB key visual does not share the bar equally with a font metrics check.
 */
export async function runPreload(keyVisualUrl: string, onProgress: Progress): Promise<void> {
  const steps: { weight: number; run: (p: Progress) => Promise<void> }[] = [
    { weight: 0.86, run: (p) => streamBytes(keyVisualUrl, p) },
    { weight: 0.14, run: fontsReady },
  ];

  const partial = steps.map(() => 0);
  const report = () => {
    const total = steps.reduce((sum, step, i) => sum + step.weight * partial[i], 0);
    onProgress(Math.min(total, 1));
  };

  await Promise.all(
    steps.map((step, i) =>
      step.run((ratio) => {
        partial[i] = ratio;
        report();
      }),
    ),
  );

  onProgress(1);
}
