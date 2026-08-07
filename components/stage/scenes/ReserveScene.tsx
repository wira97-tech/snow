"use client";

import { Check, ShareNetwork } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/Button";
import { EVENT, RESERVE_COPY, REWARDS } from "@/lib/content";
import { Z } from "@/lib/layers";

function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

/**
 * The reserve panel.
 *
 * Three rewards, three cells, arranged one large plus two stacked rather than
 * as three identical tiles. The large one carries a crop of the key visual so
 * the grid has something in it besides typography.
 */
export function ReserveScene({
  keyVisual,
  reserved,
  onReserve,
  onShare,
}: {
  keyVisual: string | null;
  reserved: boolean;
  onReserve: () => void;
  onShare: () => void;
}) {
  /* Safe to read the clock directly: this scene only ever mounts after an
     interaction, so it never takes part in hydration. */
  const days = daysUntil(EVENT.opensAt);

  return (
    <section className="layer grid place-items-center" style={{ zIndex: Z.scene }}>
      <div
        className="bevel relative w-1300 bg-ink-950/72 px-72 py-56 frost-edge backdrop-blur-[6px]"
        style={{
          opacity: "var(--panel-opacity)",
          transform: "translate3d(0, calc(var(--panel-rise) * 0.01rem), 0)",
          pointerEvents: "auto",
        }}
      >
        <div className="flex items-end justify-between gap-40">
          <h2 className="display-ital text-head text-paper">{RESERVE_COPY.title}</h2>
          <p className="pb-8 font-mono text-caption tabular-nums text-accent">
            {RESERVE_COPY.countdown(days)}
          </p>
        </div>

        <p className="mt-14 max-w-760 text-body leading-relaxed text-paper-dim">
          {RESERVE_COPY.lead}
        </p>

        {/* Rewards. Exactly three cells for exactly three rewards. */}
        <div className="mt-36 grid h-320 grid-cols-[1.32fr_1fr] gap-16">
          <article className="bevel relative overflow-hidden bg-ink-800">
            {keyVisual ? (
              <div
                className="absolute inset-0 scale-[1.9] bg-cover"
                style={{ backgroundImage: `url(${keyVisual})`, backgroundPosition: "57% 28%" }}
                aria-hidden
              />
            ) : null}
            <div
              className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/72 to-ink-950/18"
              aria-hidden
            />
            <div className="relative flex h-full flex-col justify-end p-32">
              <p className="label text-accent">{REWARDS[0].note}</p>
              <p className="mt-10 font-mono text-display leading-[1] tabular-nums text-paper">
                {REWARDS[0].qty}
              </p>
              <p className="mt-4 text-lead text-paper">{REWARDS[0].name}</p>
            </div>
          </article>

          <div className="grid grid-rows-2 gap-16">
            {REWARDS.slice(1).map((reward, i) => (
              <article
                key={reward.name}
                className="bevel relative overflow-hidden p-28"
                style={{
                  background:
                    i === 0
                      ? "radial-gradient(120% 140% at 88% 10%, rgba(127,227,255,0.22), rgba(13,43,71,0.9) 62%)"
                      : "linear-gradient(158deg, rgba(22,69,110,0.85), rgba(7,27,48,0.92))",
                }}
              >
                <div className="flex h-full items-center justify-between gap-20">
                  <div>
                    <p className="text-lead text-paper">{reward.name}</p>
                    <p className="mt-6 text-caption text-paper-dim">{reward.note}</p>
                  </div>
                  <p className="font-mono text-sub tabular-nums text-ivory">{reward.qty}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="mt-36 flex items-center justify-between gap-32">
          <p className="max-w-620 text-caption leading-relaxed text-paper-dim">
            {RESERVE_COPY.note}
          </p>

          <div className="flex shrink-0 items-center gap-16">
            <Button variant="ghost" onClick={onShare}>
              <ShareNetwork size={22} weight="bold" className="mr-10" />
              {RESERVE_COPY.share}
            </Button>
            <Button onClick={onReserve} disabled={reserved}>
              {reserved ? (
                <>
                  <Check size={22} weight="bold" className="mr-10" />
                  {RESERVE_COPY.ctaDone}
                </>
              ) : (
                RESERVE_COPY.cta
              )}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
