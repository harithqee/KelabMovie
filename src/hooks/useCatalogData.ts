import { useEffect, useMemo } from 'react';
import { localCatalog } from '../lib/localCatalog';
import { fetchRuntime } from '../lib/tmdb';
import { useCatalog } from '../store/useCatalog';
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
