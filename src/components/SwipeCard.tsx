import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { useRef } from 'react';
import { movieMeta } from '../lib/movies';
import { motionSeconds } from '../theme/tokens';
import type { Movie, Vote } from '../types';
import { BookmarkIcon } from './Icons';
import { MovieImage } from './MovieImage';

const SWIPE_DISTANCE = 120;
const SWIPE_VELOCITY = 600;

const variants = {
  enter: { scale: 0.95, opacity: 0 },
  center: { scale: 1, opacity: 1, transition: { duration: motionSeconds.fast } },
  exit: (dir: number) => ({ x: dir * 600, rotate: dir * 20, opacity: 0, transition: { duration: motionSeconds.normal } }),
};

interface Props {
  movie: Movie;
  dir: number;
  onSwipe: (v: Vote) => void;
  /** Short note shown above the title, e.g. whose wishlist it's on. */
  badge?: string;
  /** Tap / click / Enter on the card opens the movie's details. */
  onOpen: () => void;
}

export function SwipeCard({ movie, dir, onSwipe, badge, onOpen }: Props) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-15, 15]);
  const likeOpacity = useTransform(x, [20, SWIPE_DISTANCE], [0, 1]);
  const skipOpacity = useTransform(x, [-SWIPE_DISTANCE, -20], [1, 0]);
  // A drag also ends in a pointer-up, so remember it and don't treat it as a tap.
  const dragged = useRef(false);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) onSwipe('like');
    else if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) onSwipe('skip');
  };

  return (
    <motion.article
      role="button"
      tabIndex={0}
      aria-label={`${movie.title}. Open details`}
      aria-roledescription="swipe card"
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onPointerDown={() => {
        dragged.current = false;
      }}
      onDragStart={() => {
        dragged.current = true;
      }}
      onDragEnd={onDragEnd}
      onClick={() => {
        if (!dragged.current) onOpen();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      style={{ x, rotate }}
      custom={dir}
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      className="absolute inset-0 cursor-pointer touch-pan-y select-none overflow-hidden rounded-lg bg-surface-strong shadow-card"
    >
      <MovieImage src={movie.poster} alt="" title={movie.title} eager className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-surface-base via-surface-base/85 to-transparent" aria-hidden />

      <motion.span
        aria-hidden
        style={{ opacity: likeOpacity }}
        className="absolute left-6 top-6 -rotate-12 rounded-sm border-4 border-accent bg-surface-base/70 px-5 py-1 text-lg font-bold text-accent"
      >
        LIKE
      </motion.span>
      <motion.span
        aria-hidden
        style={{ opacity: skipOpacity }}
        className="absolute right-6 top-6 rotate-12 rounded-sm border-4 border-text-primary bg-surface-base/70 px-5 py-1 text-lg font-bold"
      >
        SKIP
      </motion.span>

      <div className="absolute inset-x-0 bottom-0 p-8">
        {badge && (
          <p className="mb-3 inline-flex max-w-full items-center gap-2 rounded-full border border-accent bg-surface-base/80 px-5 py-1 text-xs font-bold">
            <BookmarkIcon width={14} height={14} fill="currentColor" className="shrink-0 text-accent" />
            <span className="truncate">{badge}</span>
          </p>
        )}
        <h2 className="line-clamp-2 text-lg font-bold leading-tight">{movie.title}</h2>
        <p className="mt-2 text-sm">
          {movieMeta(movie)}
        </p>
        <p className="mt-3 line-clamp-3 text-sm">{movie.synopsis}</p>
      </div>
    </motion.article>
  );
}
