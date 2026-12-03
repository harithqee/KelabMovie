import { useEffect, useRef, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

interface Props {
  genres: string[];
  /** Lower-cased current search term, to mark the active chip. */
  active: string;
  onPick: (genre: string) => void;
}

// Page padding is 4% of <main>; inside its content box (92%) that's 4/92 ≈ 4.348%.
// The phone row bleeds to the screen edges so chips slide off the side, like YouTube.
const BLEED = 'max-md:-mx-[4.348%] max-md:px-[4.348%]';

/**
 * Genre filter chips. Phones: one row you swipe sideways, with an "All" chip and
 * edge arrows that appear when there's more to scroll. Desktop: chips wrap.
 */
export function GenreChips({ genres, active, onPick }: Props) {
  const scroller = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const updateEdges = () => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  };

  useEffect(() => {
    updateEdges();
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [genres.length]);

  const scrollBy = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.7, behavior: 'smooth' });

  const chip = (label: string, pressed: boolean, onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className="whitespace-nowrap rounded-full border border-text-secondary px-5 py-2 text-xs transition-colors duration-instant hover:bg-text-primary/10 active:bg-text-primary/20 aria-pressed:border-accent aria-pressed:font-bold"
    >
      {label}
    </button>
  );

  const arrow = (dir: 1 | -1) => (
    <div
      className={`pointer-events-none absolute inset-y-0 flex items-center md:hidden ${
        dir === 1 ? '-right-[4.348%] justify-end bg-gradient-to-l pl-10 pr-2' : '-left-[4.348%] justify-start bg-gradient-to-r pl-2 pr-10'
      } from-surface-base from-40% to-transparent`}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={() => scrollBy(dir)}
        className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-text-primary/15 active:bg-text-primary/25"
      >
        {dir === 1 ? <ChevronRightIcon /> : <ChevronLeftIcon />}
      </button>
    </div>
  );

  return (
    <div className="relative mt-5">
      <ul
        ref={scroller}
        onScroll={updateEdges}
        aria-label="Browse by genre"
        className={`flex gap-3 max-md:no-scrollbar max-md:overflow-x-auto max-md:overscroll-x-contain md:flex-wrap ${BLEED}`}
      >
        <li className="md:hidden">{chip('All', !active, () => onPick(''))}</li>
        {genres.map((g) => (
          <li key={g}>
            {chip(g, active === g.toLowerCase(), () => onPick(g))}
          </li>
        ))}
      </ul>
      {!edges.start && arrow(-1)}
      {!edges.end && arrow(1)}
    </div>
  );
}
