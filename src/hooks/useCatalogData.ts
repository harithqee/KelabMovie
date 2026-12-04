import { useEffect, useMemo } from 'react';
import { localCatalog } from '../lib/localCatalog';
import { fetchRuntime } from '../lib/tmdb';
import { useCatalog } from '../store/useCatalog';
import { useStore } from '../store/useStore';
import type { Movie } from '../types';

/** movieId -> Movie for the active source. */
export function useLookup(): Record<string, Movie> {
  const source = useCatalog((s) => s.source);
  const known = useCatalog((s) => s.known);
  return source === 'tmdb' ? known : localCatalog.record;
}

export function useMovie(movieId: string | null | undefined) {
  const lookup = useLookup();
  return movieId ? lookup[movieId] : undefined;
}

export const toMovies = (ids: string[], lookup: Record<string, Movie>) =>
  ids.map((id) => lookup[id]).filter((m): m is Movie => !!m);

/** All browsable movies, in swipe order. */
export function usePool() {
  const pool = useCatalog((s) => s.pool);
  const lookup = useLookup();
  return useMemo(() => toMovies(pool, lookup), [pool, lookup]);
}

export const useCatalogLoading = () => useCatalog((s) => s.status !== 'ready');

/**
 * How many of `ids` aren't loaded yet but are on their way (catalogue still loading, or
 * being fetched by `useResolveSyncedMovies`). Show that many skeletons in their place.
 */
export function usePendingCount(ids: readonly string[]) {
  const lookup = useLookup();
  const loading = useCatalogLoading();
  const pending = useCatalog((s) => s.pending);
  return ids.filter((id) => !lookup[id] && (loading || pending.includes(id))).length;
}

/**
 * Synced data (favourites, wishlists, votes, watched lists, reviews) can mention movies this
 * device never loaded, e.g. ones picked on another phone. Fetch those so they show up.
 */
export function useResolveSyncedMovies() {
  const ready = useCatalog((s) => s.status === 'ready' && s.source === 'tmdb');
  const users = useStore((s) => s.users);
  const wishlists = useStore((s) => s.wishlists);
  const votes = useStore((s) => s.votes);
  const watched = useStore((s) => s.watched);
  const reviews = useStore((s) => s.reviews);
  const communityReviews = useStore((s) => s.communityReviews);
  const deckQueue = useStore((s) => s.deckQueue);

  useEffect(() => {
    if (!ready) return;
    const ids = new Set<string>();
    const addAll = (list: Iterable<string> | undefined) => {
      for (const id of list ?? []) ids.add(id);
    };
    for (const u of users) addAll(u.favourites);
    for (const list of Object.values(wishlists)) addAll(list);
    for (const byUser of Object.values(votes)) for (const byMovie of Object.values(byUser)) addAll(Object.keys(byMovie));
    for (const list of Object.values(watched)) addAll(list);
    for (const byMovie of Object.values(reviews)) addAll(Object.keys(byMovie));
    addAll(communityReviews.map((r) => r.movieId));
    for (const list of Object.values(deckQueue)) addAll(list);
    useCatalog.getState().ensureMovies([...ids]);
  }, [ready, users, wishlists, votes, watched, reviews, communityReviews, deckQueue]);
}

/** TMDB list results have no runtime, so fetch it once when a movie is shown in detail. */
export function useEnsureRuntime(movie: Movie | undefined) {
  const setRuntime = useCatalog((s) => s.setRuntime);
  const source = useCatalog((s) => s.source);
  const id = movie?.id;
  const needsRuntime = source === 'tmdb' && movie?.runtime === null;

  useEffect(() => {
    if (!id || !needsRuntime) return;
    const ctrl = new AbortController();
    fetchRuntime(id, ctrl.signal)
      .then((runtime) => setRuntime(id, runtime ?? 0)) // 0 = unknown, so we don't ask again
      .catch(() => {}); // runtime is optional; the rest of the card still shows
    return () => ctrl.abort();
  }, [id, needsRuntime, setRuntime]);
}
