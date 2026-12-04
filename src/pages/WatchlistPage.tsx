import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, IconButton } from '../components/Button';
import { CardsIcon, CheckIcon, XIcon } from '../components/Icons';
import { Modal } from '../components/Modal';
import { MovieImage } from '../components/MovieImage';
import { EmptyState, Page } from '../components/Page';
import { PosterCard } from '../components/PosterCard';
import { GroupReviews, ReviewForm } from '../components/Reviews';
import { Stars } from '../components/Stars';
import { toMovies, useLookup, usePendingCount } from '../hooks/useCatalogData';
import { SkeletonMediaCard, SkeletonPosterCard, SkeletonStatus } from '../components/Skeleton';
import { useCurrentGroup, useCurrentUser, useGroupVotes, useGroupWishlists } from '../hooks/useCurrent';
import { averageStars, matchedMovies, movieMeta } from '../lib/movies';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { Movie } from '../types';

const TABS = [
  { id: 'matches', label: 'Group matches' },
  { id: 'wishlists', label: 'Wishlists' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export default function WatchlistPage() {
  const group = useCurrentGroup();
  const [params, setParams] = useSearchParams();
  const tab: TabId = params.get('tab') === 'wishlists' ? 'wishlists' : 'matches';
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  if (!group) {
    return (
      <Page title="Watchlist">
        <EmptyState title="No group selected" text="Your watchlist is shared with a group. Create or join one first." action={{ to: '/groups', label: 'Create or join a group' }} />
      </Page>
    );
  }

  const select = (id: TabId) => setParams(id === 'matches' ? {} : { tab: id }, { replace: true });

  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  const onTabKey = (e: KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
    select(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <Page
      title={`${group.name} watchlist`}
      subtitle={tab === 'matches' ? 'Movies everyone in the group liked.' : 'What each person in the group wants to watch.'}
    >
      <div role="tablist" aria-label="Watchlist views" className="inline-flex rounded-full bg-surface-strong p-1">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => (tabRefs.current[i] = el)}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => select(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className={`min-h-11 rounded-full px-7 text-sm font-bold transition-colors duration-instant ${
              tab === t.id ? 'bg-text-primary text-surface-base' : 'text-text-primary hover:bg-text-primary/10 active:bg-text-primary/20'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-8">
        {tab === 'matches' ? <MatchesPanel /> : <WishlistsPanel />}
      </div>
    </Page>
  );
}

function WishlistsPanel() {
  const me = useCurrentUser();
  const lists = useGroupWishlists();
  const lookup = useLookup();
  const total = new Set(lists.flatMap((l) => l.ids.filter((id) => lookup[id]))).size;

  return (
    <div className="space-y-12">
      {total > 0 && (
        <Link
          to="/swipe?deck=wishlists"
          className="inline-flex min-h-11 items-center gap-3 rounded-sm bg-text-primary px-7 py-3 text-sm font-bold text-surface-base transition-colors duration-instant hover:bg-text-primary/80 active:bg-text-primary/70"
        >
          <CardsIcon /> Swipe through everyone's wishlists ({total})
        </Link>
      )}
      {lists.map(({ user, ids }) => (
        <WishlistSection key={user.id} userId={user.id} name={user.name} ids={ids} isMe={user.id === me.id} />
      ))}
    </div>
  );
}

function WishlistSection({ userId, name, ids, isMe }: { userId: string; name: string; ids: string[]; isMe: boolean }) {
  const lookup = useLookup();
  const loadingCount = usePendingCount(ids);
  const movies = toMovies(ids, lookup);
  const headingId = `wishlist-${userId}`;
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="text-md font-bold">
        {isMe ? 'Your wishlist' : `${name}'s wishlist`} <span className="font-normal text-text-secondary">({movies.length})</span>
      </h2>
      {loadingCount > 0 && <SkeletonStatus label={`Loading ${isMe ? 'your' : `${name}'s`} wishlist`} />}
      {movies.length === 0 && loadingCount === 0 ? (
        <p className="mt-3 text-sm text-text-secondary">
          {isMe ? 'Nothing yet. Use the bookmark button on any poster or in a movie’s details.' : `${name} hasn't added anything yet.`}
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 md:grid-cols-6">
          {movies.map((m) => (
            <li key={m.id}>
              <PosterCard movie={m} />
            </li>
          ))}
          {Array.from({ length: loadingCount }, (_, i) => (
            <li key={`loading-${i}`}>
              <SkeletonPosterCard />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MatchesPanel() {
  const group = useCurrentGroup();
  const votes = useGroupVotes();
  const watched = useStore((s) => (group ? s.watched[group.id] : undefined));
  const reviews = useStore((s) => (group ? s.reviews[group.id] : undefined));
  const markWatched = useStore((s) => s.markWatched);
  const openDetails = useUI((s) => s.openDetails);
  const [reviewId, setReviewId] = useState<string | null>(null);

  const lookup = useLookup();
  const matches = useMemo(() => matchedMovies(group, votes, lookup), [group, votes, lookup]);
  const upNext = matches.filter((m) => !watched?.includes(m.id));
  const seen = toMovies(watched ?? [], lookup);
  const seenLoading = usePendingCount(watched ?? []);
  const reviewMovie = reviewId ? lookup[reviewId] : undefined;

  return (
    <>
      <section aria-labelledby="up-next">
        <h2 id="up-next" className="text-md font-bold">
          Up next ({upNext.length})
        </h2>
        {upNext.length === 0 ? (
          <div className="mt-5">
            <EmptyState title="No matches yet — start swiping!" text="When everyone in the group likes the same movie, it shows up here." action={{ to: '/swipe', label: 'Start swiping' }} />
          </div>
        ) : (
          <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {upNext.map((m) => (
              <MovieListItem key={m.id} movie={m} onOpen={() => openDetails(m.id)}>
                <Button size="sm" icon={<CheckIcon />} onClick={() => markWatched(m.id)} aria-label={`Mark ${m.title} as watched`}>
                  Mark as watched
                </Button>
              </MovieListItem>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="watched" className="mt-12">
        <h2 id="watched" className="text-md font-bold">
          Watched ({seen.length})
        </h2>
        {seenLoading > 0 && <SkeletonStatus label="Loading watched movies" />}
        {seen.length === 0 && seenLoading === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">Nothing watched yet. Mark a match as watched to review it together.</p>
        ) : (
          <ul className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {seen.map((m) => {
              const avg = averageStars(reviews?.[m.id]);
              return (
                <MovieListItem key={m.id} movie={m} onOpen={() => openDetails(m.id)}>
                  <p className="flex items-center gap-2 text-sm">
                    {avg === null ? <span className="text-text-secondary">No reviews yet</span> : <><Stars value={avg} size={16} /> {avg.toFixed(1)}</>}
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => setReviewId(m.id)} aria-label={`Review ${m.title} together`}>
                    Review together
                  </Button>
                </MovieListItem>
              );
            })}
            {Array.from({ length: seenLoading }, (_, i) => (
              <li key={`loading-${i}`}>
                <SkeletonMediaCard />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={!!reviewMovie} onClose={() => setReviewId(null)} labelledBy="review-title" className="max-w-xl">
        {reviewMovie && (
          <div className="space-y-8 p-7 md:p-10">
            <div className="flex items-start justify-between gap-5">
              <h2 id="review-title" className="line-clamp-2 text-lg font-bold">
                Review {reviewMovie.title}
              </h2>
              <IconButton label="Close review" onClick={() => setReviewId(null)}>
                <XIcon />
              </IconButton>
            </div>
            <ReviewForm movieId={reviewMovie.id} />
            <GroupReviews movieId={reviewMovie.id} />
          </div>
        )}
      </Modal>
    </>
  );
}

function MovieListItem({ movie, onOpen, children }: { movie: Movie; onOpen: () => void; children: ReactNode }) {
  return (
    <li className="flex gap-6 rounded-md bg-surface-strong p-5">
      <button type="button" onClick={onOpen} aria-label={`More info about ${movie.title}`} className="w-24 shrink-0 rounded-xs">
        <MovieImage src={movie.poster} alt="" title={movie.title} className="aspect-[2/3] w-full rounded-xs" />
      </button>
      <div className="flex min-w-0 flex-col items-start gap-3">
        <h3 className="line-clamp-2 text-md font-bold leading-tight">{movie.title}</h3>
        <p className="text-sm text-text-secondary">{movieMeta(movie, false)}</p>
        <div className="mt-auto flex flex-col items-start gap-3">{children}</div>
      </div>
    </li>
  );
}
