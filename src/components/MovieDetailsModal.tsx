import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCurrentGroup, useDeckStatus, useGroupVotes, useGroupWishlists } from '../hooks/useCurrent';
import { useEnsureRuntime, useMovie } from '../hooks/useCatalogData';
import { matchPercent, movieMeta } from '../lib/movies';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { ReactNode } from 'react';
import type { Movie } from '../types';
import { IconButton } from './Button';
import { BookmarkIcon, CheckIcon, PlusIcon, XIcon } from './Icons';
import { Modal } from './Modal';
import { MovieImage } from './MovieImage';
import { useWishlistToggle } from './PosterCard';
import { GroupReviews } from './Reviews';
import { CommunityReviews } from './reviews/CommunityReviews';

export function MovieDetailsModal() {
  const id = useUI((s) => s.detailsId);
  const close = useUI((s) => s.closeDetails);
  const movie = useMovie(id);
  useEnsureRuntime(movie);
  // Keep the last movie rendered while the exit animation runs.
  const last = useRef<Movie>();
  if (movie) last.current = movie;
  const shown = movie ?? last.current;

  // Close when the page changes, e.g. a reviewer's profile link inside the dialog.
  const { key } = useLocation();
  const firstKey = useRef(key);
  useEffect(() => {
    if (key !== firstKey.current) {
      firstKey.current = key;
      close();
    }
  }, [key, close]);

  return (
    <Modal open={!!movie} onClose={close} labelledBy="details-title">
      {shown && <DetailsContent movie={shown} onClose={close} />}
    </Modal>
  );
}

/** Round outlined icon button (as on the poster hover panel) with a short caption underneath. */
function RoundAction({ label, onClick, disabled, pressed, children }: { label: string; onClick: () => void; disabled?: boolean; pressed?: boolean; children: ReactNode }) {
  return (
    <div className="flex w-20 flex-col items-center gap-2 text-center">
      <IconButton
        label={label}
        onClick={onClick}
        disabled={disabled}
        aria-pressed={pressed}
        className={`h-12 w-12 ${pressed ? 'border-accent text-accent' : ''}`}
      >
        {children}
      </IconButton>
      <span aria-hidden className={`text-xs leading-tight ${disabled ? 'text-text-secondary' : ''}`}>
        {label}
      </span>
    </div>
  );
}

const deckButtonText = { available: 'Add to swipe deck', queued: 'In your swipe deck', swiped: 'Already swiped', 'no-group': 'Join a group to swipe' };

function DetailsContent({ movie, onClose }: { movie: Movie; onClose: () => void }) {
  const status = useDeckStatus(movie.id);
  const addToDeck = useStore((s) => s.addToDeck);
  const showToast = useUI((s) => s.showToast);
  const wish = useWishlistToggle(movie);
  const currentUserId = useStore((s) => s.currentUserId);
  const group = useCurrentGroup();
  const votes = useGroupVotes();
  const pct = matchPercent(movie, group, votes);
  // Other group members who wishlisted this movie.
  const wishedBy = useGroupWishlists()
    .filter((w) => w.user.id !== currentUserId && w.ids.includes(movie.id))
    .map((w) => w.user.name);

  return (
    <>
      <div className="relative aspect-video w-full">
        <MovieImage src={movie.backdrop} alt="" title={movie.title} className="h-full w-full rounded-t-lg" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-surface-strong to-transparent" aria-hidden />
        <IconButton label="Close details" onClick={onClose} className="absolute right-5 top-5">
          <XIcon />
        </IconButton>
      </div>
      <div className="relative -mt-12 space-y-7 px-7 pb-10 md:px-10">
        <div>
          <h2 id="details-title" className="line-clamp-2 text-lg font-bold leading-tight md:text-xl">
            {movie.title}
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            <span className="font-bold text-accent">{pct === null ? 'New' : `${pct}% match`}</span>
            {' · '}
            {[movieMeta(movie, false), movie.rating > 0 ? `${movie.rating.toFixed(1)}/10` : 'Not rated yet'].filter(Boolean).join(' · ')}
          </p>
          <ul className="mt-3 flex flex-wrap gap-3" aria-label="Genres">
            {movie.genres.map((g) => (
              <li key={g} className="rounded-full border border-text-secondary px-5 py-1 text-xs">
                {g}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm md:text-md">{movie.synopsis}</p>
        {/* Same round buttons as the poster hover panel, with a caption under each. */}
        <div className="flex flex-wrap gap-8">
          <RoundAction
            label={deckButtonText[status]}
            disabled={status !== 'available'}
            onClick={() => {
              addToDeck(movie.id);
              showToast(`Added ${movie.title} to your swipe deck`);
            }}
          >
            {status === 'available' ? <PlusIcon /> : <CheckIcon />}
          </RoundAction>
          <RoundAction
            label={wish.inList ? 'On your wishlist' : 'Add to wishlist'}
            pressed={wish.inList}
            onClick={wish.toggle}
          >
            <BookmarkIcon fill={wish.inList ? 'currentColor' : 'none'} />
          </RoundAction>
        </div>
        {wishedBy.length > 0 && (
          <p className="flex items-center gap-2 text-sm">
            <BookmarkIcon width={16} height={16} fill="currentColor" className="text-accent" />
            On {wishedBy.length === 1 ? 'the wishlist' : 'wishlists'} of <strong>{wishedBy.join(', ')}</strong>
          </p>
        )}
        <CommunityReviews movieId={movie.id} movieTitle={movie.title} />
        <GroupReviews movieId={movie.id} />
      </div>
    </>
  );
}
