"use client";

import { ArrowCounterClockwise, ShareNetwork } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/Button";
import { CHAPTERS, CLOSING_COPY } from "@/lib/content";
import { Z } from "@/lib/layers";

/**
 * The closing card.
 *
 * This used to be a pre-registration panel with a reward table and a countdown,
 * which was the wrong ending for a page that is a profile of six people. What a
 * walk like this owes you at the end is the list you just walked, so that is
 * what it is: all six at once, in the order they stand.
 */
export function ClosingScene({
  onAgain,
  onHall,
  onShare,
}: {
  onAgain: () => void;
  onHall: () => void;
  onShare: () => void;
}) {
  return (
    <section className="layer grid place-items-center" style={{ zIndex: Z.scene }}>
      <div
        className="panel bevel relative w-1340 bg-ink-950/74 px-72 py-56 frost-edge backdrop-blur-[6px]"
        style={{ pointerEvents: "auto" }}
      >
        <h2 className="display-ital text-head text-paper">{CLOSING_COPY.title}</h2>
        <p className="mt-14 max-w-780 text-body leading-relaxed text-paper-dim">
          {CLOSING_COPY.lead}
        </p>

        {/* Six of them, two rows of three. Six items, six cells. */}
        <ul className="mt-40 grid grid-cols-3 gap-x-40 gap-y-32">
          {CHAPTERS.map((c) => (
            <li key={c.id} className="border-t border-accent/25 pt-16">
              <div className="flex items-baseline gap-14">
                <span className="font-mono text-caption tabular-nums text-ivory/70">
                  {String(c.id).padStart(2, "0")}
                </span>
                <span className="label text-accent">{c.role}</span>
              </div>
              <p className="display-ital mt-6 text-sub text-paper">{c.name}</p>
            </li>
          ))}
        </ul>

        <div className="mt-48 flex items-center justify-end gap-16">
          <Button variant="ghost" onClick={onShare}>
            <ShareNetwork size={22} weight="bold" className="mr-10" />
            {CLOSING_COPY.share}
          </Button>
          <Button variant="ghost" onClick={onHall}>
            {CLOSING_COPY.hall}
          </Button>
          <Button onClick={onAgain}>
            <ArrowCounterClockwise size={22} weight="bold" className="mr-10" />
            {CLOSING_COPY.again}
          </Button>
        </div>
      </div>
    </section>
  );
}
