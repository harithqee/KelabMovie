import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchIcon } from '../components/Icons';
import { SkeletonPosterCard } from '../components/Skeleton';
import { GenreChips } from '../components/GenreChips';
import { Page } from '../components/Page';
import { PeopleResults, usePeopleSearch } from '../components/PeopleResults';
import { PosterCard } from '../components/PosterCard';
import { usePool } from '../hooks/useCatalogData';
import { useMovieSearch } from '../hooks/useMovieSearch';
import { fetchTrendingToday } from '../lib/tmdb';
import { useCatalog } from '../store/useCatalog';
import type { Movie } from '../types';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const term = q.trim().toLowerCase();

  const pool = usePool();
  const source = useCatalog((s) => s.source);
  const genres = useMemo(() => [...new Set(pool.flatMap((m) => m.genres))].sort(), [pool]);

  // Titles (all of TMDB when connected), plus loaded movies whose genre matches.
  const { results: titleHits, searching, error: searchError } = useMovieSearch(q);
  const results = useMemo(() => {
    if (!term) return [];
    const genreHits = pool.filter((m) => m.genres.some((g) => g.toLowerCase().includes(term)));
    const seen = new Set<string>();
    return [...titleHits, ...genreHits].filter((m) => !seen.has(m.id) && seen.add(m.id));
  }, [term, pool, titleHits]);

  const people = usePeopleSearch(q);

  // Shown while the box is empty: today's TMDB trending, or the loaded movies without TMDB.
  const addMovies = useCatalog((s) => s.addMovies);
  const [trending, setTrending] = useState<Movie[]>([]);
  useEffect(() => {
    if (source !== 'tmdb') return;
    const ctrl = new AbortController();
    fetchTrendingToday(ctrl.signal)
      .then((movies) => {
        addMovies(movies);
        setTrending(movies);
      })
      .catch(() => {}); // fall back to the loaded movies
    return () => ctrl.abort();
  }, [source, addMovies]);
  const browse = trending.length ? trending : pool;

  const setQuery = (value: string) => setParams(value ? { q: value } : {}, { replace: true });

  let status =
    source === 'tmdb'
      ? 'Search any movie on TMDB by title, pick a genre, or find people by name.'
      : `Start typing to search ${pool.length} movies or find people by name.`;
  if (term) {
    const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    status = searching
      ? 'Searching…'
      : `${count(results.length, 'movie', 'movies')}${people.length ? ` and ${count(people.length, 'person', 'people')}` : ''} for “${q.trim()}”`;
  }

  return (
    <Page title="Search">
      <div className="relative max-w-xl">
        <label htmlFor="search" className="sr-only">
          Search movies by title or genre, or people by name
        </label>
        <SearchIcon className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-text-secondary" />
        <input
          id="search"
          type="search"
          autoFocus
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Movie, genre or person, e.g. Horror"
          className="w-full rounded-sm border border-text-secondary bg-surface-strong py-3 pl-12 pr-5 text-md text-text-primary placeholder:text-text-secondary hover:border-text-primary"
        />
      </div>
      <GenreChips genres={genres} active={term} onPick={setQuery} />

      <p aria-live="polite" className="mt-8 text-sm text-text-secondary">
        {status}
      </p>
      {searchError && (
        <p role="alert" className="mt-3 text-sm font-bold">
          {searchError}
        </p>
      )}
      <PeopleResults people={people} />
      {term && !searching && !searchError && results.length === 0 && (
        <p className="mt-6 text-sm">
          {people.length ? 'No movies match.' : 'No movies or people match.'} Try a different title, a name, or a genre like Comedy.
        </p>
      )}
      {people.length > 0 && results.length > 0 && (
        <h2 className="mt-10 text-md font-bold">
          Movies <span className="font-normal text-text-secondary">({results.length})</span>
        </h2>
      )}
      {!term && browse.length > 0 && (
        <h2 className="mt-10 text-md font-bold">{trending.length ? "Today's trending" : 'Browse movies'}</h2>
      )}
      <ul className="mt-5 grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 md:grid-cols-6" aria-busy={searching || undefined}>
        {searching
          ? Array.from({ length: 12 }, (_, i) => (
              <li key={`skeleton-${i}`}>
                <SkeletonPosterCard />
              </li>
            ))
          : (term ? results : browse).map((m) => (
              <li key={m.id}>
                <PosterCard movie={m} />
              </li>
            ))}
      </ul>
    </Page>
  );
}
