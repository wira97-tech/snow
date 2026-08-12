/**
 * The court crest.
 *
 * A geometric mark, not an illustration: a dashed ring, six diamonds set on it,
 * and a six-armed star at the centre. Six of each, one per person, which is the
 * only reason the mark has the shape it has.
 *
 * Built from primitives on purpose. The loading beat needs something to hold the
 * frame before the wordmark arrives, and a drawn crest would be one more asset
 * to load during the exact moment the page is trying to load its assets.
 */
export function Emblem({ className = "" }: { className?: string }) {
  const arms = [0, 60, 120, 180, 240, 300];

  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden focusable="false">
      <g fill="none" stroke="currentColor" strokeLinejoin="round">
        {/* Ring */}
        <circle r="82" strokeWidth="0.9" strokeDasharray="1 5" opacity="0.55" />
        <circle r="70" strokeWidth="0.6" opacity="0.22" />

        {/* Diamonds set on the ring */}
        {arms.map((a) => (
          <path
            key={`ring-${a}`}
            d="M0 -82 L5 -76 L0 -70 L-5 -76 Z"
            transform={`rotate(${a})`}
            fill="currentColor"
            stroke="none"
            opacity="0.75"
          />
        ))}
      </g>

      {/* Centre star: one elongated arm per person */}
      <g fill="currentColor">
        {arms.map((a) => (
          <path
            key={`arm-${a}`}
            d="M0 -56 L9 -20 L0 0 L-9 -20 Z"
            transform={`rotate(${a})`}
            opacity={a % 120 === 0 ? 1 : 0.82}
          />
        ))}
        <circle r="6.5" />
        <circle r="13" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.5" />
      </g>
    </svg>
  );
}
