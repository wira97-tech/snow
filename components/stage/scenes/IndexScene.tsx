"use client";

import { Button } from "@/components/ui/Button";
import { EVENT, INDEX_COPY } from "@/lib/content";
import { Z } from "@/lib/layers";

/**
 * The hall.
 *
 * Everything here reads a variable the `index` clip owns. The frame ornaments
 * come in on frame 32, the copy rides with them, and the buttons do not exist
 * until frame 92. That gap is deliberate: for the first three seconds the
 * composition is the only thing asking for attention.
 */
export function IndexScene({
  onBegin,
  onReserve,
}: {
  onBegin: () => void;
  onReserve: () => void;
}) {
  return (
    <section className="layer" style={{ zIndex: Z.scene }}>
      {/* Frame ornaments. The reference calls these `main_yy_top` and
          `main_yy_down` and fades them as a pair. */}
      <div style={{ opacity: "var(--orn-opacity)" }} aria-hidden>
        <div className="absolute inset-x-120 top-118 h-px bg-gradient-to-r from-transparent via-accent/45 to-transparent" />
        <div className="absolute inset-x-260 top-124 h-px bg-gradient-to-r from-transparent via-paper/18 to-transparent" />
        <div className="absolute inset-x-260 bottom-128 h-px bg-gradient-to-r from-transparent via-paper/18 to-transparent" />
        <div className="absolute inset-x-120 bottom-122 h-px bg-gradient-to-r from-transparent via-accent/45 to-transparent" />
      </div>

      {/* Title lockup, left of centre so it does not fight the sovereign in
          the middle of the artwork. */}
      <div
        className="absolute left-140 top-206 w-780"
        style={{ opacity: "var(--orn-opacity)" }}
      >
        <p className="label text-accent">{INDEX_COPY.kicker}</p>
        <h1 className="display-ital mt-16 text-display text-paper drop-shadow-[0_0.05rem_0.28rem_rgba(3,12,24,0.92)]">
          {EVENT.wordmark.join(" ")} {EVENT.wordmarkTail}
        </h1>
        <p className="mt-20 max-w-620 text-body leading-relaxed text-paper-dim">
          {INDEX_COPY.lead}
        </p>
      </div>

      <div
        className="absolute inset-x-0 bottom-206 flex flex-col items-center gap-26"
        style={{ opacity: "var(--cta-opacity)", pointerEvents: "auto" }}
      >
        <div className="flex items-center gap-20">
          <Button onClick={onBegin}>{INDEX_COPY.primary}</Button>
          <Button variant="ghost" onClick={onReserve}>
            {INDEX_COPY.secondary}
          </Button>
        </div>
      </div>
    </section>
  );
}
