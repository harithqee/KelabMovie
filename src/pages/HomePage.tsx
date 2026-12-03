import { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/Button';
import { Hero } from '../components/Hero';
import { Row } from '../components/Row';
import { toMovies, useCatalogLoading, useLookup } from '../hooks/useCatalogData';
import { useCurrentGroup, useGroupVotes } from '../hooks/useCurrent';
import { averageStars, matchedMovies } from '../lib/movies';
import { useCatalog } from '../store/useCatalog';
import { useStore } from '../store/useStore';
import type { Movie } from '../types';

export default function HomePage() {
  const loading = useCatalogLoading();
  const lookup = useLookup();
  const rows = useCatalog((s) => s.rows);
  const source = useCatalog((s) => s.source);
  const error = useCatalog((s) => s.error);
  const reload = useCatalog((s) => s.load);
  const group = useCurrentGroup();
  const votes = useGroupVotes();
  const watched = useStore((s) => (group ? s.watched[group.id] : undefined));
  const reviews = useStore((s) => (group ? s.reviews[group.id] : undefined));

  const data = useMemo(() => {
    const matches = matchedMovies(group, votes, lookup);

    // Most-liked by the group first.
    const likes = new Map<string, number>();
    for (const uid of group?.memberIds ?? []) {
      for (const [id, v] of Object.entries(votes[uid] ?? {})) if (v === 'like') likes.set(id, (likes.get(id) ?? 0) + 1);
    }
    const groupTrending = toMovies([...likes].sort((a, b) => b[1] - a[1]).map(([id]) => id), lookup);

    const groupTopRated = (watched ?? [])
      .map((id) => ({ m: lookup[id], avg: averageStars(reviews?.[id]) }))
      .filter((x): x is { m: Movie; avg: number } => !!x.m && x.avg !== null)
      .sort((a, b) => b.avg - a.avg)
      .map((x) => x.m);

    const weekTrending = toMovies(rows.trending, lookup);
    const trendingMY = toMovies(rows.trendingMY ?? [], lookup);
    const localFavs = toMovies(rows.localFavs ?? [], lookup);
    const genreRows = Object.entries(rows.genres).map(([title, ids]) => ({ title, movies: toMovies(ids, lookup) }));
    const allTimeTop = toMovies(rows.topRated, lookup);

    const candidates = [
      ...matches.filter((m) => !watched?.includes(m.id)),
      ...weekTrending,
      ...genreRows.flatMap((r) => r.movies),
    ];
    const featured = candidates.find((m) => m.backdrop) ?? candidates[0];

    // Hero rotates through the group's matches (ones not watched yet, else all of them).
    const withBackdrop = matches.filter((m) => m.backdrop);
    const unwatched = withBackdrop.filter((m) => !watched?.includes(m.id));
    const heroMatches = unwatched.length > 0 ? unwatched : withBackdrop;

    return { matches, groupTrending, groupTopRated, weekTrending, trendingMY, localFavs, genreRows, allTimeTop, featured, heroMatches };
  }, [group, votes, lookup, rows, watched, reviews]);

  const hero = useRandomRotation(data.heroMatches);

  return (
    <main id="main" tabIndex={-1} className="pb-16 focus:outline-none">
      <Hero
        movie={hero.movie ?? data.featured}
        loading={loading}
        label={hero.movie && group ? `${group.name} matched this` : undefined}
        onPauseChange={hero.setPaused}
        slides={hero.movie ? { movies: data.heroMatches, activeId: hero.movie.id, onSelect: hero.select } : undefined}
      />
      <div className="relative z-10 -mt-16 md:-mt-24">
        {error && (
          <div role="alert" className="mx-page mb-5 flex flex-wrap items-center gap-5 rounded-md border border-accent bg-surface-strong p-6 text-sm">
            <p className="min-w-0 flex-1">
              <strong>Couldn't load movies from TMDB.</strong> {error} Showing sample movies instead.
            </p>
            <Button size="sm" variant="secondary" onClick={() => reload(true)}>
              Try again
            </Button>
          </div>
        )}
        {source === 'tmdb' && <Row title="Trending this week" movies={data.weekTrending} loading={loading} />}
        {source === 'tmdb' && <Row title="Trending in Malaysia this week" movies={data.trendingMY} loading={loading} />}
        {source === 'tmdb' && <Row title="Local favourites" movies={data.localFavs} loading={loading} />}
        <Row title="Trending in your group" movies={data.groupTrending} loading={loading} />
        <Row title="Your group's matches" movies={data.matches} loading={loading} emptyMessage="No matches yet — start swiping!" />
        {(loading && data.genreRows.length === 0 ? ['Action', 'Comedy', 'Horror', 'Romance'].map((title) => ({ title, movies: [] })) : data.genreRows).map((r) => (
          <Row key={r.title} title={r.title} movies={r.movies} loading={loading} />
        ))}
        <Row title="Top rated by your group" movies={data.groupTopRated} loading={loading} />
        <Row title="Top rated of all time" movies={data.allTimeTop} loading={loading} />
      </div>
    </main>
  );
}

const ROTATE_MS = 8000;

/**
 * Picks a random movie from `movies`, then every few seconds swaps to another random one
 * (never the same twice in a row). The next backdrop is preloaded so the swap doesn't flash.
 * Pauses while the tab is hidden or the hero is hovered / focused.
 */
function useRandomRotation(movies: Movie[]) {
  const key = movies.map((m) => m.id).join(',');
  const [id, setId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);

  // New list (e.g. switched group, new match): start on a random one.
  useEffect(() => {
    setId(movies.length ? movies[Math.floor(Math.random() * movies.length)].id : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (movies.length < 2 || paused) return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const others = movies.filter((m) => m.id !== id);
      const next = others[Math.floor(Math.random() * others.length)];
      const img = new Image();
      const swap = () => !cancelled && setId(next.id);
      img.onload = swap;
      img.onerror = swap;
      img.src = next.backdrop;
    }, ROTATE_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, id, paused]);

  // Picking a dot shows that movie and restarts the timer (the interval effect depends on `id`).
  return { movie: movies.find((m) => m.id === id), setPaused, select: setId };
}
