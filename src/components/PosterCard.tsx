import { useCurrentGroup, useDeckStatus, useGroupVotes, useInMyWishlist, type DeckStatus } from '../hooks/useCurrent';
import { matchPercent } from '../lib/movies';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { Movie } from '../types';
import { IconButton } from './Button';
import { BookmarkIcon, CheckIcon, InfoIcon, PlusIcon } from './Icons';
import { MovieImage } from './MovieImage';

export const deckLabel = (status: DeckStatus, title: string) =>
  ({
    available: `Add ${title} to swipe deck`,
    queued: `${title} is already in your swipe deck`,
    swiped: `You already swiped on ${title}`,
    'no-group': 'Join a group to use the swipe deck',
  })[status];

/** Current user's wishlist state for a movie, with a toggle that confirms via toast. */
export function useWishlistToggle(movie: Movie) {
  const inList = useInMyWishlist(movie.id);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const showToast = useUI((s) => s.showToast);
  const toggle = () => {
    const added = toggleWishlist(movie.id);
    showToast(added ? `Added ${movie.title} to your wishlist` : `Removed ${movie.title} from your wishlist`);
  };
  return { inList, toggle };
}

export function PosterCard({ movie }: { movie: Movie }) {
  const group = useCurrentGroup();
  const votes = useGroupVotes();
  const status = useDeckStatus(movie.id);
  const addToDeck = useStore((s) => s.addToDeck);
  const openDetails = useUI((s) => s.openDetails);
  const showToast = useUI((s) => s.showToast);
  const wish = useWishlistToggle(movie);
  const pct = matchPercent(movie, group, votes);
  const matchText = pct === null ? 'New' : `${pct}% match`;

  const add = () => {
    addToDeck(movie.id);
    showToast(`Added ${movie.title} to your swipe deck`);
  };

  return (
    <div className="group relative rounded-xs transition-[transform,box-shadow] duration-fast mouse:hover:z-10 mouse:hover:shadow-card mouse:focus-within:z-10 mouse:focus-within:shadow-card mouse:motion-safe:hover:scale-110 mouse:motion-safe:focus-within:scale-110">
      <button
        type="button"
        onClick={() => openDetails(movie.id)}
        aria-label={`${movie.title}, ${movie.year}. ${matchText}. Open details`}
        className="block w-full rounded-xs"
      >
        <MovieImage src={movie.poster} alt="" title={movie.title} className="aspect-[2/3] w-full rounded-xs" />
      </button>

      {/* Hover / focus panel, mouse devices only. On touch, a tap opens details, which has the same actions. */}
      <div className="pointer-events-none absolute hidden mouse:block inset-x-0 bottom-0 rounded-b-xs bg-gradient-to-t from-surface-base via-surface-base/95 to-transparent px-3 pb-3 pt-10 opacity-0 transition-opacity duration-fast mouse:group-hover:pointer-events-auto mouse:group-hover:opacity-100 mouse:group-focus-within:pointer-events-auto mouse:group-focus-within:opacity-100">
        <p className="truncate text-xs font-bold">{movie.title}</p>
        <p className="text-xs">
          <span className="font-bold text-accent">{matchText}</span> · {movie.year}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <IconButton label={deckLabel(status, movie.title)} onClick={add} disabled={status !== 'available'}>
            {status === 'available' ? <PlusIcon width={18} height={18} /> : <CheckIcon width={18} height={18} />}
          </IconButton>
          <IconButton
            label={wish.inList ? `Remove ${movie.title} from your wishlist` : `Add ${movie.title} to your wishlist`}
            aria-pressed={wish.inList}
            onClick={wish.toggle}
            className={wish.inList ? 'border-accent text-accent' : ''}
          >
            <BookmarkIcon width={18} height={18} fill={wish.inList ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton label={`More info about ${movie.title}`} onClick={() => openDetails(movie.id)}>
            <InfoIcon width={18} height={18} />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
