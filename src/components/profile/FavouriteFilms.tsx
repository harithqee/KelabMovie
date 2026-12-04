import { useState } from 'react';
import { useCatalogLoading, useLookup, usePendingCount, usePool } from '../../hooks/useCatalogData';
import { useCurrentUser } from '../../hooks/useCurrent';
import { useMovieSearch } from '../../hooks/useMovieSearch';
import { MAX_FAVOURITES, useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import type { Movie } from '../../types';
import { IconButton } from '../Button';
import { PlusIcon, SearchIcon, StarIcon, XIcon } from '../Icons';
import { Modal } from '../Modal';
import { MovieImage } from '../MovieImage';
import { Stars } from '../Stars';
import { PeopleLinks } from '../PeopleLinks';
import { Skeleton, SkeletonPosterCard, SkeletonStatus } from '../Skeleton';

/**
 * Letterboxd-style "favourite films": up to four posters, each with that person's review.
 * `editable` (your own profile) adds the empty slots, picker, remove buttons and review shortcuts.
 */
export function FavouriteFilms({ userId, editable, isMe = false }: { userId: string; editable: boolean; isMe?: boolean }) {
  const user = useStore((s) => s.users.find((u) => u.id === userId));
  const lookup = useLookup();
  const [picking, setPicking] = useState(false);
  const ids = user?.favourites ?? [];
  const favourites = ids.map((id) => lookup[id]).filter((m): m is Movie => !!m);
  const loadingCount = usePendingCount(ids);
  const filled = favourites.length + loadingCount;
  // Your own profile shows the open "+" slots in view mode too, so you can add without editing.
  const canAdd = editable || isMe;
  const emptySlots = canAdd ? Math.max(0, MAX_FAVOURITES - filled) : 0;

  return (
    <section aria-labelledby="favourites-heading">
      <h2 id="favourites-heading" className="text-md font-bold">
        Favourite films {canAdd && <span className="font-normal text-text-secondary">({favourites.length}/{MAX_FAVOURITES})</span>}
      </h2>
      {!isMe && !editable && filled === 0 && (
        <p className="mt-3 text-sm text-text-secondary">{`${user?.name ?? 'They'} hasn’t picked any favourite films yet.`}</p>
      )}
      {loadingCount > 0 && <SkeletonStatus label="Loading favourite films" />}
      <ul className={`grid grid-cols-4 gap-3 md:gap-5 ${filled === 0 && !canAdd ? '' : 'mt-5'}`}>
        {favourites.map((m) => (
          <li key={m.id}>
            <FavouriteCard movie={m} userId={userId} name={isMe ? 'You' : (user?.name ?? 'They')} editable={editable} isMe={isMe} />
          </li>
        ))}
        {Array.from({ length: loadingCount }, (_, i) => (
          <li key={`loading-${i}`}>
            <FavouriteSkeleton />
          </li>
        ))}
        {Array.from({ length: emptySlots }, (_, i) => (
          <li key={`empty-${i}`}>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-3 rounded-xs border-2 border-dashed border-text-secondary/60 p-2 text-center text-xs text-text-primary md:text-sm transition-colors duration-instant hover:border-text-primary hover:bg-text-primary/5 active:bg-text-primary/10"
            >
              <PlusIcon width={28} height={28} />
              <span className="max-md:sr-only">Add a favourite</span>
            </button>
          </li>
        ))}
      </ul>
      {picking && <FavouritePicker onClose={() => setPicking(false)} />}
    </section>
  );
}

/** Same shape as FavouriteCard: poster, title, stars and a line of review. */
function FavouriteSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <Skeleton className="aspect-[2/3] w-full shadow-card" />
      <Skeleton className="h-3 w-4/5" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

function FavouriteCard({ movie, userId, name, editable, isMe }: { movie: Movie; userId: string; name: string; editable: boolean; isMe: boolean }) {
  const review = useStore((s) => s.communityReviews.find((r) => r.movieId === movie.id && r.userId === userId));
  const removeFavourite = useStore((s) => s.removeFavourite);
  const openDetails = useUI((s) => s.openDetails);
  const [showSpoilers, setShowSpoilers] = useState(false);

  // Four columns on phones are narrow, so text is a size smaller there.
  return (
    <article className="flex h-full flex-col gap-3" aria-label={`Favourite: ${movie.title}`}>
      <div className="relative">
        <button type="button" onClick={() => openDetails(movie.id)} aria-label={`More info about ${movie.title}`} className="block w-full rounded-xs">
          <MovieImage src={movie.poster} alt="" title={movie.title} className="aspect-[2/3] w-full rounded-xs shadow-card" />
        </button>
        {editable && (
          <IconButton label={`Remove ${movie.title} from favourites`} onClick={() => removeFavourite(movie.id)} className="absolute right-1 top-1 max-md:h-8 max-md:w-8 md:right-3 md:top-3">
            <XIcon width={18} height={18} />
          </IconButton>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="truncate text-xs font-bold md:text-sm">
          {movie.title} {movie.year > 0 && <span className="font-normal text-text-secondary max-md:hidden">{movie.year}</span>}
        </h3>
        {review ? (
          <div className="mt-2 space-y-2 text-xs md:text-sm">
            <Stars value={review.stars} size={14} />
            {review.withUserIds && review.withUserIds.length > 0 && (
              <p>
                <span className="text-text-secondary">With</span> <PeopleLinks ids={review.withUserIds} />
              </p>
            )}
            {review.text &&
              (review.spoilers && !showSpoilers ? (
                <p>
                  <span className="text-text-secondary">Spoilers.</span>{' '}
                  <button type="button" onClick={() => setShowSpoilers(true)} className="rounded-xs font-bold underline hover:text-accent">
                    Show
                  </button>
                </p>
              ) : (
                <p className="line-clamp-5 break-words md:line-clamp-4">“{review.text}”</p>
              ))}
            {editable && (
              <button type="button" onClick={() => openDetails(movie.id, true)} className="rounded-xs font-bold underline hover:text-accent">
                Edit review
              </button>
            )}
          </div>
        ) : editable ? (
          <button
            type="button"
            onClick={() => openDetails(movie.id, true)}
            className="mt-2 inline-flex items-center gap-2 rounded-xs text-xs font-bold underline hover:text-accent md:text-sm"
          >
            <StarIcon width={14} height={14} filled={false} /> Write review
          </button>
        ) : (
          <p className="mt-2 text-xs text-text-secondary md:text-sm">{isMe ? 'You haven’t' : `${name} hasn’t`} reviewed this yet.</p>
        )}
      </div>
    </article>
  );
}

function FavouritePicker({ onClose }: { onClose: () => void }) {
  const user = useCurrentUser();
  const addFavourite = useStore((s) => s.addFavourite);
  const showToast = useUI((s) => s.showToast);
  const pool = usePool();
  const catalogLoading = useCatalogLoading();
  const [query, setQuery] = useState('');
  const { term, results, searching, error } = useMovieSearch(query);
  const favs = user.favourites ?? [];
  const shown = (term ? results : pool).slice(0, 12);

  const pick = (m: Movie) => {
    if (addFavourite(m.id)) {
      showToast(`Added ${m.title} to your favourites`);
      onClose();
    }
  };

  const loading = term ? searching : catalogLoading && pool.length === 0;
  let status = 'Popular right now. Search to find any film.';
  if (loading) status = term ? 'Searching…' : 'Loading films…';
  else if (term) status = `${results.length} ${results.length === 1 ? 'result' : 'results'}`;

  return (
    <Modal open onClose={onClose} labelledBy="fav-picker-title" className="max-w-2xl">
      <div className="space-y-5 p-7 md:p-8">
        <h2 id="fav-picker-title" className="pr-12 text-lg font-bold">
          Add a favourite film
        </h2>
        <div className="relative">
          <label htmlFor="fav-search" className="sr-only">
            Search for a film
          </label>
          <SearchIcon className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            id="fav-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for a film"
            className="w-full rounded-sm border border-text-secondary bg-surface-base py-3 pl-12 pr-5 text-sm text-text-primary placeholder:text-text-secondary hover:border-text-primary"
          />
        </div>
        <p aria-live="polite" className="text-sm text-text-secondary">
          {status}
        </p>
        {error && (
          <p role="alert" className="text-sm font-bold">
            {error}
          </p>
        )}
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4" aria-busy={loading || undefined}>
          {loading &&
            Array.from({ length: 8 }, (_, i) => (
              <li key={`skeleton-${i}`}>
                <SkeletonPosterCard />
              </li>
            ))}
          {!loading && shown.map((m) => {
            const already = favs.includes(m.id);
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => pick(m)}
                  disabled={already}
                  aria-label={already ? `${m.title} is already a favourite` : `Add ${m.title}${m.year ? ` (${m.year})` : ''} to favourites`}
                  className="group block w-full rounded-xs text-left disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <MovieImage src={m.poster} alt="" title={m.title} className="aspect-[2/3] w-full rounded-xs transition-opacity duration-instant group-hover:opacity-80" />
                  <span className="mt-1 block truncate text-xs font-bold">{m.title}</span>
                  <span className="block text-xs">{m.year || '—'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <IconButton label="Close" onClick={onClose} className="absolute right-5 top-5">
        <XIcon />
      </IconButton>
    </Modal>
  );
}
