import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useCurrentGroup } from '../hooks/useCurrent';
import { formatRuntime } from '../lib/movies';
import { useUI } from '../store/useUI';
import { motionSeconds } from '../theme/tokens';
import type { Movie } from '../types';
import { Button } from './Button';
import { InfoIcon, StarIcon } from './Icons';
import { MovieImage } from './MovieImage';

interface HeroProps {
  movie?: Movie;
  loading: boolean;
  /** Small purple line above the title. Defaults to "Featured for <group>". */
  label?: string;
  /** Called with true while the hero is hovered or has focus, so a rotation can pause. */
  onPauseChange?: (paused: boolean) => void;
  /** Dots under the hero, one per movie, to show and pick which one is on screen. */
  slides?: { movies: Movie[]; activeId: string; onSelect: (id: string) => void };
}

export function Hero({ movie, loading, label, onPauseChange, slides }: HeroProps) {
  const navigate = useNavigate();
  const openDetails = useUI((s) => s.openDetails);
  const group = useCurrentGroup();
  const runtime = movie ? formatRuntime(movie.runtime) : '';

  return (
    <section
      aria-label="Featured movie"
      className="relative h-[72vh] min-h-[460px] w-full overflow-hidden md:h-[88vh]"
      onMouseEnter={() => onPauseChange?.(true)}
      onMouseLeave={() => onPauseChange?.(false)}
      onFocus={() => onPauseChange?.(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onPauseChange?.(false);
      }}
    >
      {loading || !movie ? (
        <div className="shimmer absolute inset-0" aria-hidden />
      ) : (
        // Crossfade between movies plus a slow settle-in. MotionConfig skips the scale for reduced motion.
        <AnimatePresence initial={false}>
          <motion.div
            key={movie.id}
            className="absolute inset-0"
            initial={{ scale: 1.08, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ scale: { duration: 8, ease: 'easeOut' }, opacity: { duration: 1 } }}
          >
            <MovieImage src={movie.backdrop} alt="" title="" eager className="h-full w-full" />
          </motion.div>
        </AnimatePresence>
      )}
      {/* Scrims keep text over the image above 4.5:1 */}
      <div className="absolute inset-0 bg-surface-base/30" aria-hidden />
      <div className="absolute inset-0 bg-gradient-to-r from-surface-base/95 via-surface-base/55 to-transparent" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-surface-base via-surface-base/75 to-transparent" aria-hidden />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-surface-base/80 to-transparent" aria-hidden />

      {movie && !loading && (
        <motion.div
          key={`${movie.id}-text`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: motionSeconds.normal, ease: 'easeOut' }}
          // Bottom padding clears the first row, which overlaps the hero.
          className="absolute inset-x-0 bottom-0 max-w-3xl px-page pb-24 md:pb-36"
        >
          <p className="flex items-center gap-3 text-sm font-bold uppercase tracking-widest text-accent">
            <span aria-hidden className="h-[2px] w-8 rounded-full bg-accent" />
            {label ?? (group ? `Featured for ${group.name}` : 'Featured tonight')}
          </p>
          <h1 className="mt-5 line-clamp-2 text-xl font-bold leading-tight tracking-tight md:text-hero">{movie.title}</h1>

          <ul className="mt-5 flex flex-wrap items-center gap-3 text-sm" aria-label="Movie facts">
            {movie.rating > 0 && (
              <li className="inline-flex items-center gap-2 rounded-full bg-surface-base/70 px-5 py-1 font-bold">
                <StarIcon width={16} height={16} className="text-accent" />
                {movie.rating.toFixed(1)}
                <span className="sr-only">out of 10</span>
              </li>
            )}
            {movie.year > 0 && <li>{movie.year}</li>}
            {runtime && <li>{runtime}</li>}
            {movie.genres.slice(0, 3).map((g) => (
              <li key={g} className="rounded-full border border-text-primary/50 px-5 py-1 text-xs">
                {g}
              </li>
            ))}
          </ul>

          <p className="mt-5 line-clamp-3 max-w-xl text-sm md:text-md">{movie.synopsis}</p>
          <div className="mt-8 flex flex-wrap gap-5">
            <Button onClick={() => navigate('/swipe')}>Start swiping</Button>
            <Button variant="secondary" icon={<InfoIcon />} onClick={() => openDetails(movie.id)}>
              More info
            </Button>
          </div>
        </motion.div>
      )}
      {slides && slides.movies.length > 1 && !loading && (
        // Sits between the buttons and the first row, which overlaps the hero's bottom edge.
        <div role="group" aria-label="Group matches" className="absolute bottom-16 left-0 flex gap-1 px-page md:bottom-[104px]">
          {slides.movies.map((m, i) => {
            const active = m.id === slides.activeId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => slides.onSelect(m.id)}
                aria-label={`Match ${i + 1} of ${slides.movies.length}: ${m.title}`}
                aria-current={active || undefined}
                className="group flex h-8 items-center px-1"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-normal ${
                    active ? 'w-7 bg-accent' : 'w-2 bg-text-primary/50 group-hover:bg-text-primary'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
