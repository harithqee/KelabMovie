import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence } from 'framer-motion';
import { UserAvatar } from '../components/Avatar';
import { BookmarkIcon, CardsIcon, HeartIcon, XIcon } from '../components/Icons';
import { MatchModal } from '../components/MatchModal';
import { MovieImage } from '../components/MovieImage';
import { EmptyState, Page } from '../components/Page';
import { SwipeCard } from '../components/SwipeCard';
import { toMovies, useCatalogLoading, useEnsureRuntime, useLookup } from '../hooks/useCatalogData';
import { useCurrentGroup, useCurrentUser, useDeckVotes, useGroupWishlists } from '../hooks/useCurrent';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../store/useCatalog';
import { deckId, deckKey, useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { Vote } from '../types';

export default function SwipePage() {
  const loading = useCatalogLoading();
  const pool = useCatalog((s) => s.pool);
  const lookup = useLookup();
  const user = useCurrentUser();
  const group = useCurrentGroup();
  const votes = useDeckVotes();
  const queue = useStore((s) => s.deckQueue[deckKey(deckId(s), user.id)]);
  const vote = useStore((s) => s.vote);
  const [dir, setDir] = useState(1);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  // Which deck: everything, or the union of every group member's wishlist.
  const [params, setParams] = useSearchParams();
  const deckType: 'all' | 'wishlists' = params.get('deck') === 'wishlists' ? 'wishlists' : 'all';
  const wishlists = useGroupWishlists();
  const wishlistIds = useMemo(
    () => [...new Set(wishlists.flatMap((w) => w.ids))].filter((id) => lookup[id]),
    [wishlists, lookup],
  );

  const deck = useMemo(() => {
    const mine = votes[user.id] ?? {};
    if (deckType === 'wishlists') return toMovies(wishlistIds.filter((id) => !mine[id]), lookup);
    // Movies added with "Add to swipe deck" come first, then everything not yet swiped.
    const queued = (queue ?? []).filter((id) => !mine[id]);
    const rest = pool.filter((id) => !mine[id] && !queued.includes(id));
    return toMovies([...queued, ...rest], lookup);
  }, [deckType, wishlistIds, votes, queue, user.id, pool, lookup]);

  const current = deck[0];
  const next = deck[1];
  useEnsureRuntime(current);

  const users = useStore((s) => s.users);
  const openDetails = useUI((s) => s.openDetails);
  const wishedBy = current
    ? wishlists.filter((w) => w.ids.includes(current.id)).map((w) => (w.user.id === user.id ? 'your' : `${w.user.name}'s`))
    : [];
  const setDeckType = (t: 'all' | 'wishlists') => setParams(t === 'all' ? {} : { deck: t }, { replace: true });
  const others = users.filter((u) => u.id !== user.id && group?.memberIds.includes(u.id));
  const likedBy = current ? others.filter((u) => votes[u.id]?.[current.id] === 'like') : [];

  const decide = useCallback(
    (v: Vote) => {
      if (!current) return;
      setDir(v === 'like' ? 1 : -1);
      const matched = vote(current.id, v);
      setAnnouncement(`${v === 'like' ? 'Liked' : 'Skipped'} ${current.title}.`);
      if (matched) setMatchId(current.id);
    },
    [current, vote],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.body.dataset.modal === 'open') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        decide('like');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        decide('skip');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [decide]);

  return (
    <Page
      title={group ? `Swipe with ${group.name}` : 'Swipe'}
      compactOnMobile
      subtitle="Tap the card for details. Drag it or use the buttons: right to like, left to skip."
    >
      {/* Deck switcher */}
      <div className="mb-3 flex justify-center md:mb-5">
        <div role="group" aria-label="Swipe deck" className="inline-flex rounded-full bg-surface-strong p-1">
          {(
            [
              { id: 'all', label: 'All movies', icon: <CardsIcon width={18} height={18} /> },
              { id: 'wishlists', label: `${group ? 'Group wishlists' : 'My wishlist'} (${wishlistIds.length})`, icon: <BookmarkIcon width={18} height={18} /> },
            ] as const
          ).map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={deckType === d.id}
              onClick={() => setDeckType(d.id)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-bold transition-colors duration-instant ${
                deckType === d.id ? 'bg-text-primary text-surface-base' : 'text-text-primary hover:bg-text-primary/10 active:bg-text-primary/20'
              }`}
            >
              {d.icon}
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div role="status" className="flex flex-col items-center">
          <span className="sr-only">Loading movies</span>
          <div aria-hidden className="shimmer mt-12 aspect-[2/3] w-[min(88vw,340px,calc((100dvh_-_375px)*2/3))] md:w-[min(85vw,340px,calc(52vh*2/3))] rounded-lg" />
        </div>
      ) : !current ? (
        deckType === 'wishlists' ? (
          wishlistIds.length === 0 ? (
            <EmptyState
              title="No wishlists yet"
              text={`Add movies to your wishlist with the bookmark button on any poster${group ? `, and ask the others in ${group.name} to do the same` : ''}.`}
              action={{ to: '/', label: 'Browse movies' }}
            />
          ) : (
            <EmptyState
              title="You've swiped every wishlist movie"
              text={group ? "Check the group's matches, or switch back to All movies to keep going." : 'Switch back to All movies to keep going.'}
              action={group ? { to: '/watchlist', label: 'Open watchlist' } : { to: '/', label: 'Browse movies' }}
            />
          )
        ) : (
          group ? (
            <EmptyState title="You've swiped through everything" text="Check your watchlist for matches, or switch user to swipe as someone else in the group." action={{ to: '/watchlist', label: 'Open watchlist' }} />
          ) : (
            <EmptyState title="You've swiped through everything" text="Create or join a group to match movies with friends." action={{ to: '/groups', label: 'Create or join a group' }} />
          )
        )
      ) : (
        // Clip sideways at the screen edges (page padding is 4% of <main> = 4.348% of this box), so a card
        // flying off on swipe can't widen the page and make it jump or zoom out on phones.
        <div className="-mx-[4.348%] flex flex-col items-center overflow-x-clip px-[4.348%]">
          <div className="relative aspect-[2/3] w-[min(88vw,340px,calc((100dvh_-_375px)*2/3))] md:w-[min(85vw,340px,calc(52vh*2/3))]">
            {next && (
              <div aria-hidden className="absolute inset-0 translate-y-5 scale-95 overflow-hidden rounded-lg opacity-50">
                <MovieImage src={next.poster} alt="" title={next.title} className="h-full w-full" />
              </div>
            )}
            <AnimatePresence custom={dir} initial={false}>
              <SwipeCard key={current.id} movie={current} dir={dir} onSwipe={decide} onOpen={() => openDetails(current.id)} badge={wishedBy.length ? `On ${joinNames(wishedBy)} ${wishedBy.length > 1 ? 'wishlists' : 'wishlist'}` : undefined} />
            </AnimatePresence>
          </div>
          {/* What the rest of the group thinks: the nudge toward a match */}
          <div className="mt-5 flex min-h-9 items-center gap-3 text-sm md:mt-8">
            {likedBy.length > 0 && (
              <span className="flex -space-x-2" aria-hidden>
                {likedBy.map((u) => (
                  <UserAvatar key={u.id} userId={u.id} />
                ))}
              </span>
            )}
            <p>
              {!group
                ? <span className="text-text-secondary">Swiping solo. <Link to="/groups" className="font-bold text-text-primary underline">Join a group</Link> to match with friends.</span>
                : others.length === 0
                ? 'Invite people to your group to start matching.'
                : likedBy.length === others.length
                  ? <><strong className="text-accent">Everyone else liked this.</strong> Like it to match!</>
                  : likedBy.length > 0
                    ? <><strong>{joinNames(likedBy.map((u) => u.name))}</strong> liked this</>
                    : <span className="text-text-secondary">No one in {group.name} has liked this yet</span>}
            </p>
          </div>

          <div className="mt-3 flex items-start gap-12 md:mt-6">
            <SwipeButton label={`Skip ${current.title}`} shortcut="ArrowLeft" hint="←" text="Skip" onClick={() => decide('skip')}>
              <XIcon width={28} height={28} />
            </SwipeButton>
            <SwipeButton label={`Like ${current.title}`} shortcut="ArrowRight" hint="→" text="Like" primary onClick={() => decide('like')}>
              <HeartIcon width={28} height={28} />
            </SwipeButton>
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <MatchModal movieId={matchId} onClose={() => setMatchId(null)} />
    </Page>
  );
}

const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

interface SwipeButtonProps {
  label: string;
  text: string;
  onClick: () => void;
  children: ReactNode;
  shortcut?: string;
  hint?: string;
  primary?: boolean;
}

/** Round swipe control with a visible text label (and key hint on desktop). */
function SwipeButton({ label, text, onClick, children, shortcut, hint, primary }: SwipeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-keyshortcuts={shortcut}
      className="group flex flex-col items-center gap-2 rounded-md"
    >
      <span
        className={`flex h-16 w-16 items-center justify-center rounded-full transition-[transform,background-color,border-color] duration-instant motion-safe:group-active:scale-90 ${
          primary
            ? 'bg-text-primary text-surface-base shadow-card group-hover:bg-text-primary/80'
            : 'border-2 border-text-primary/60 bg-surface-strong text-text-primary group-hover:border-text-primary group-hover:bg-text-primary/10'
        }`}
      >
        {children}
      </span>
      <span className="flex items-center gap-2 text-sm font-bold">
        {text}
        {hint && (
          <kbd aria-hidden className="hidden rounded-xs border border-text-secondary px-2 font-sans text-xs text-text-primary md:inline">
            {hint}
          </kbd>
        )}
      </span>
    </button>
  );
}
