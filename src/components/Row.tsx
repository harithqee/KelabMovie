import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { Movie } from '../types';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { SkeletonPoster } from './MovieImage';
import { PosterCard } from './PosterCard';

interface Props {
  title: string;
  movies: Movie[];
  loading?: boolean;
  /** Shown when the row is empty. Without it, an empty row is hidden. */
  emptyMessage?: string;
}

export function Row({ title, movies, loading = false, emptyMessage }: Props) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const reduceMotion = useReducedMotion();

  const update = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = listRef.current;
    window.addEventListener('resize', update);
    el?.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('resize', update);
      el?.removeEventListener('scroll', update);
    };
  }, [update, movies.length, loading]);

  const empty = !loading && movies.length === 0;
  if (empty && !emptyMessage) return null;

  const scroll = (dir: 1 | -1) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const arrow =
    'absolute bottom-6 top-6 z-20 hidden w-[4%] min-w-8 items-center justify-center bg-surface-base/60 text-text-primary transition-opacity duration-instant hover:bg-surface-base/80 active:bg-surface-base md:flex disabled:pointer-events-none disabled:opacity-0';

  return (
    <section aria-labelledby={id} className="relative mt-5">
      <h2 id={id} className="px-page text-md font-bold md:text-lg">
        {title}
      </h2>
      {empty ? (
        <p className="px-page py-6 text-sm text-text-secondary">{emptyMessage}</p>
      ) : (
        <div className="relative">
          <ul
            ref={listRef}
            aria-busy={loading || undefined}
            className="no-scrollbar grid snap-x scroll-px-page auto-cols-[31%] grid-flow-col gap-3 overflow-x-auto px-page py-6 sm:auto-cols-[23%] md:auto-cols-[15.5%]"
          >
            {loading
              ? Array.from({ length: 7 }, (_, i) => (
                  <li key={i}>
                    <SkeletonPoster />
                  </li>
                ))
              : movies.map((m) => (
                  <li key={m.id} className="snap-start">
                    <PosterCard movie={m} />
                  </li>
                ))}
          </ul>
          {loading && <span className="sr-only">Loading {title}</span>}
          <button type="button" aria-label={`Scroll ${title} left`} disabled={!canLeft} onClick={() => scroll(-1)} className={`${arrow} left-0`}>
            <ChevronLeftIcon width={28} height={28} />
          </button>
          <button type="button" aria-label={`Scroll ${title} right`} disabled={!canRight} onClick={() => scroll(1)} className={`${arrow} right-0`}>
            <ChevronRightIcon width={28} height={28} />
          </button>
        </div>
      )}
    </section>
  );
}
