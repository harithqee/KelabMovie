import { useEffect, useMemo, useState } from 'react';
import { searchMovies } from '../lib/tmdb';
import { useCatalog } from '../store/useCatalog';
import { toMovies, useLookup, usePool } from './useCatalogData';

/**
 * Title search. With TMDB it searches the whole TMDB catalogue (debounced, results
 * saved so they can be opened later); with sample data it filters the local movies.
 */
export function useMovieSearch(query: string) {
  const term = query.trim().toLowerCase();
  const pool = usePool();
  const lookup = useLookup();
  const source = useCatalog((s) => s.source);
  const addMovies = useCatalog((s) => s.addMovies);
  const [remote, setRemote] = useState<{ term: string; ids: string[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (source !== 'tmdb' || !term) {
      setRemote(null);
      setSearching(false);
      setError('');
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    setError('');
    const timer = window.setTimeout(() => {
      searchMovies(term, ctrl.signal)
        .then((movies) => {
          addMovies(movies);
          setRemote({ term, ids: movies.map((m) => m.id) });
        })
        .catch((err: unknown) => {
          if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : 'Search failed.');
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setSearching(false);
        });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [term, source, addMovies]);

  const results = useMemo(() => {
    if (!term) return [];
    if (source === 'tmdb') return remote?.term === term ? toMovies(remote.ids, lookup) : [];
    return pool.filter((m) => m.title.toLowerCase().includes(term));
  }, [term, source, remote, lookup, pool]);

  return { term, results, searching, error };
}
