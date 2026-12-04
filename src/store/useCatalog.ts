import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { localCatalog } from '../lib/localCatalog';
import { fetchCatalog, fetchMovie, tmdbEnabled, type CatalogRows } from '../lib/tmdb';
import type { Movie } from '../types';

const CACHE_MS = 6 * 60 * 60 * 1000; // refetch TMDB lists after 6 hours

interface CatalogState {
  status: 'idle' | 'loading' | 'ready';
  source: 'tmdb' | 'local';
  /** Set when TMDB failed and we fell back to the sample movies. */
  error: string | null;
  pool: string[];
  rows: CatalogRows;
  /**
   * Every TMDB movie we've seen, kept so matches, watched movies and reviews
   * still resolve after the trending lists change.
   */
  known: Record<string, Movie>;
  fetchedAt: number;
  /** Ids `ensureMovies` is still fetching, so the UI can show placeholders for them. */
  pending: string[];
  load: (force?: boolean) => Promise<void>;
  addMovies: (movies: Movie[]) => void;
  /**
   * Fetches movies this device hasn't seen yet (e.g. a favourite picked on another phone).
   * Each id is tried once per session.
   */
  ensureMovies: (ids: string[]) => void;
  setRuntime: (movieId: string, runtime: number) => void;
}

const EMPTY_ROWS: CatalogRows = { trending: [], trendingMY: [], localFavs: [], topRated: [], genres: {} };
let inflight: Promise<void> | null = null;

// Movie ids already fetched or being fetched this session (also covers ones TMDB doesn't have).
const requested = new Set<string>();
const queue: string[] = [];
let workers = 0;
const MAX_WORKERS = 4;

// Keep a runtime we already looked up when the same movie comes back from a list.
const merge = (known: Record<string, Movie>, movies: Movie[]) => ({
  ...known,
  ...Object.fromEntries(movies.map((m) => [m.id, { ...m, runtime: known[m.id]?.runtime ?? m.runtime }])),
});

export const useCatalog = create<CatalogState>()(
  persist(
    (set, get) => ({
      status: 'idle',
      source: tmdbEnabled ? 'tmdb' : 'local',
      error: null,
      pool: [],
      rows: EMPTY_ROWS,
      known: {},
      fetchedAt: 0,
      pending: [],

      load: (force = false) => {
        if (inflight) return inflight;
        const fallBackToLocal = (error: string | null) =>
          set({ status: 'ready', source: 'local', error, pool: localCatalog.pool, rows: localCatalog.rows });

        if (!tmdbEnabled) {
          fallBackToLocal(null);
          return Promise.resolve();
        }
        const s = get();
        // A cache saved without `localFavs` is from an older version, so refetch it.
        const cacheFresh = s.pool.length > 0 && Array.isArray(s.rows.localFavs) && Date.now() - s.fetchedAt < CACHE_MS;
        if (!force && s.source === 'tmdb' && cacheFresh) {
          set({ status: 'ready', error: null });
          return Promise.resolve();
        }

        set({ status: 'loading', error: null });
        inflight = fetchCatalog()
          .then((data) =>
            set((st) => ({
              status: 'ready',
              source: 'tmdb',
              pool: data.pool,
              rows: data.rows,
              known: merge(st.known, data.movies),
              fetchedAt: Date.now(),
            })),
          )
          .catch((err: unknown) => fallBackToLocal(err instanceof Error ? err.message : 'Could not reach TMDB.'))
          .finally(() => {
            inflight = null;
          });
        return inflight;
      },

      addMovies: (movies) => set((st) => ({ known: merge(st.known, movies) })),

      ensureMovies: (ids) => {
        if (!tmdbEnabled) return;
        const known = get().known;
        const added: string[] = [];
        for (const id of ids) {
          if (id.startsWith('tmdb-') && !known[id] && !requested.has(id)) {
            requested.add(id);
            queue.push(id);
            added.push(id);
          }
        }
        if (added.length) set((st) => ({ pending: [...st.pending, ...added] }));
        const work = async () => {
          workers++;
          try {
            for (let id = queue.shift(); id; id = queue.shift()) {
              try {
                const movie = await fetchMovie(id);
                if (movie) get().addMovies([movie]);
              } catch {
                requested.delete(id); // network or rate-limit error: allow a later retry
              } finally {
                set((st) => ({ pending: st.pending.filter((p) => p !== id) }));
              }
            }
          } finally {
            workers--;
          }
        };
        while (workers < MAX_WORKERS && queue.length > 0) void work();
      },

      setRuntime: (movieId, runtime) =>
        set((st) => (st.known[movieId] ? { known: { ...st.known, [movieId]: { ...st.known[movieId], runtime } } } : {})),
    }),
    {
      name: 'flickpick-catalog',
      version: 1,
      // Only cache TMDB results; sample data always comes from the JSON file.
      partialize: (s) =>
        s.source === 'tmdb'
          ? { known: s.known, pool: s.pool, rows: s.rows, fetchedAt: s.fetchedAt, source: s.source }
          : { known: s.known },
    },
  ),
);
