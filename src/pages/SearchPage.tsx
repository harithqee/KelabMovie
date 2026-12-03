import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchIcon, SpinnerIcon } from '../components/Icons';
import { GenreChips } from '../components/GenreChips';
import { Page } from '../components/Page';
import { PosterCard } from '../components/PosterCard';
import { usePool } from '../hooks/useCatalogData';
import { useMovieSearch } from '../hooks/useMovieSearch';
import { useCatalog } from '../store/useCatalog';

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

  const setQuery = (value: string) => setParams(value ? { q: value } : {}, { replace: true });

  let status = source === 'tmdb' ? 'Search any movie on TMDB by title, or pick a genre.' : `Start typing to search ${pool.length} movies.`;
  if (term) {
    status = searching
      ? 'Searching…'
      : `${results.length} ${results.length === 1 ? 'result' : 'results'} for “${q.trim()}”`;
  }

  return (
    <Page title="Search">
      <div className="relative max-w-xl">
        <label htmlFor="search" className="sr-only">
          Search by title or genre
        </label>
        <SearchIcon className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-text-secondary" />
        <input
          id="search"
          type="search"
          autoFocus
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title or genre, e.g. Horror"
          className="w-full rounded-sm border border-text-secondary bg-surface-strong py-3 pl-12 pr-5 text-md text-text-primary placeholder:text-text-secondary hover:border-text-primary"
        />
      </div>
      <GenreChips genres={genres} active={term} onPick={setQuery} />

      <p aria-live="polite" className="mt-8 flex items-center gap-3 text-sm text-text-secondary">
        {searching && <SpinnerIcon />}
        {status}
      </p>
      {searchError && (
        <p role="alert" className="mt-3 text-sm font-bold">
          {searchError}
        </p>
      )}
      {term && !searching && !searchError && results.length === 0 && (
        <p className="mt-3 text-sm">No movies match. Try a different title or a genre like Comedy.</p>
      )}
      <ul className="mt-5 grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 md:grid-cols-6">
        {results.map((m) => (
          <li key={m.id}>
            <PosterCard movie={m} />
          </li>
        ))}
      </ul>
    </Page>
  );
}
