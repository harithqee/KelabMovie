// Stacked, upward-slanted wordmark with uneven hand-made letters and a thin
// inline highlight. Purely decorative: the surrounding link carries the name.

// Small fixed tilts per letter (degrees) so it looks hand-drawn but never jitters.
const TILTS = [-4, 3, -2, 4, -3, 2, -4, 3, -1];

function Word({ text, className, inverted = false }: { text: string; className: string; inverted?: boolean }) {
  const letters = text.split('').map((ch, i) => (
    <span key={i} className="inline-block" style={{ transform: `rotate(${TILTS[i % TILTS.length]}deg)` }}>
      {ch}
    </span>
  ));
  return (
    <span className={`relative block whitespace-nowrap leading-none ${className}`}>
      {/* Normal: purple letters, light highlight. Inverted: white letters, purple highlight. */}
      <span className={inverted ? 'text-text-primary' : 'text-accent'}>{letters}</span>
      {/* Same letters again as a thin outline, nudged up-left: reads as an inline highlight. */}
      <span className={`absolute left-0 top-0 -translate-x-px -translate-y-px ${inverted ? 'logo-inline-accent' : 'logo-inline'}`}>
        {letters}
      </span>
    </span>
  );
}

export function Logo() {
  return (
    <span aria-hidden className="inline-flex -skew-y-6 flex-col font-display uppercase tracking-wide">
      <Word text="Kelab" className="ml-5 text-md md:ml-7 md:text-lg" />
      <Word text="Movie" inverted className="-mt-1 text-xl md:-mt-2 md:text-hero" />
    </span>
  );
}
