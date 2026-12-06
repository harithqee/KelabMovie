import type { Movie } from '../types';

const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

// Set one of these in .env.local (see .env.example).
const TOKEN = import.meta.env.VITE_TMDB_READ_TOKEN as string | undefined;
const KEY = import.meta.env.VITE_TMDB_API_KEY as string | undefined;
export const tmdbEnabled = Boolean(TOKEN || KEY);

// TMDB's movie genre ids. They rarely change, so they're hardcoded to save a request.
const GENRES: Record<number, string> = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime', 99: 'Documentary',
  18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
  9648: 'Mystery', 10749: 'Romance', 878: 'Sci-Fi', 10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western',
};

/** Genres that get their own row on the home page. */
export const ROW_GENRES = { Action: 28, Comedy: 35, Horror: 27, Romance: 10749 };

export interface CatalogRows {
  trending: string[];
  trendingMY: string[];
  localFavs: string[];
  topRated: string[];
  genres: Record<string, string[]>;
}

export interface CatalogData {
  movies: Movie[];
  pool: string[]; // browse / swipe order
  rows: CatalogRows;
}

interface TmdbMovie {
  id: number;
  title: string;
  release_date?: string;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  vote_average: number;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  runtime?: number | null;
  original_language?: string;
}

interface TmdbPage {
  results: TmdbMovie[];
}

export class TmdbError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function get<T>(path: string, params: Record<string, string | number> = {}, signal?: AbortSignal): Promise<T> {
  const url = new URL(API + path);
  url.searchParams.set('language', 'en-US');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  if (!TOKEN && KEY) url.searchParams.set('api_key', KEY);

  const res = await fetch(url, {
    signal,
    headers: TOKEN ? { accept: 'application/json', Authorization: `Bearer ${TOKEN}` } : { accept: 'application/json' },
  });
  if (!res.ok) {
    const message =
      res.status === 401
        ? 'TMDB rejected the API key (401). Check the key in .env.local.'
        : res.status === 429
          ? 'Too many requests to TMDB (429). Try again in a moment.'
          : `TMDB request failed (${res.status}).`;
    throw new TmdbError(res.status, message);
  }
  return res.json() as Promise<T>;
}

export const tmdbId = (movieId: string) => (movieId.startsWith('tmdb-') ? movieId.slice(5) : null);

function toMovie(m: TmdbMovie): Movie {
  const genres = m.genres?.map((g) => GENRES[g.id] ?? g.name) ?? m.genre_ids?.map((id) => GENRES[id]).filter(Boolean) ?? [];
  return {
    id: `tmdb-${m.id}`,
    title: m.title,
    year: m.release_date ? Number(m.release_date.slice(0, 4)) : 0,
    genres,
    runtime: m.runtime ?? null, // list endpoints don't include it; filled in later
    rating: Math.round(m.vote_average * 10) / 10,
    synopsis: m.overview || 'No synopsis available yet.',
    poster: m.poster_path ? `${IMG}/w342${m.poster_path}` : '',
    backdrop: m.backdrop_path ? `${IMG}/w1280${m.backdrop_path}` : '',
  };
}

const usable = (m: TmdbMovie) => !!m.release_date && !!m.poster_path && !!m.overview;
// Some local releases have no English synopsis on TMDB, so don't require one.
const usableNoOverview = (m: TmdbMovie) => !!m.release_date && !!m.poster_path;

/**
 * Hand-picked Malaysian pop-culture favourites. TMDB has no list for these, so each
 * one is looked up by title; the year (when given) picks the right film.
 * Edit this list to change the "Local favourites" row.
 */
export const LOCAL_FAVOURITES: { title: string; year?: number }[] = [
  { title: 'Adnan Sempit', year: 2010 },
  { title: 'Bini-Biniku Gangster' },
  { title: 'Papadom', year: 2009 },
  { title: 'Magika', year: 2010 },
  { title: 'Hantu Kak Limah Balik Rumah', year: 2010 },
  { title: 'KL Gangster', year: 2011 },
  { title: 'Ombak Rindu', year: 2011 },
  { title: 'Abang Long Fadil', year: 2014 },
  { title: 'Polis Evo', year: 2015 },
  { title: 'Ola Bola', year: 2016 },
  { title: 'Hantu Kak Limah', year: 2018 },
  { title: 'Upin & Ipin: Keris Siamang Tunggal', year: 2019 },
  { title: 'Mat Kilau', year: 2022 },
  { title: 'Cicak-Man', year: 2006 },
  { title: 'Sepet', year: 2004 },
];

async function findLocalFavourite(fav: { title: string; year?: number }, signal?: AbortSignal) {
  const search = async (params: Record<string, string | number>) =>
    (await get<TmdbPage>('/search/movie', { query: fav.title, include_adult: 'false', ...params }, signal)).results.filter(
      (m) => m.release_date,
    );
  let results = fav.year ? await search({ year: fav.year }) : [];
  if (results.length === 0) results = await search({});
  // Prefer the Malay-language match so a same-named foreign film doesn't win.
  return results.find((m) => m.original_language === 'ms') ?? results[0] ?? null;
}

/** Trending, trending in Malaysia, top rated and one list per row genre (7 requests), plus local favourites lookups. */
export async function fetchCatalog(signal?: AbortSignal): Promise<CatalogData> {
  const genreNames = Object.keys(ROW_GENRES);
  const discover = (genreId: number) =>
    get<TmdbPage>('/discover/movie', { with_genres: genreId, sort_by: 'popularity.desc', 'vote_count.gte': 300, include_adult: 'false' }, signal);

  // One title that can't be found shouldn't break the whole catalog, hence allSettled.
  const localLookups = Promise.allSettled(LOCAL_FAVOURITES.map((fav) => findLocalFavourite(fav, signal)));

  const [trending, trendingMY, topRated, ...genrePages] = await Promise.all([
    get<TmdbPage>('/trending/movie/week', {}, signal),
    // TMDB has no per-country trending list. The closest match is what's playing in
    // Malaysian cinemas right now, which TMDB returns most popular first.
    get<TmdbPage>('/movie/now_playing', { region: 'MY' }, signal),
    get<TmdbPage>('/movie/top_rated', {}, signal),
    ...Object.values(ROW_GENRES).map(discover),
  ]);

  const byId = new Map<string, Movie>();
  const ids = (page: TmdbPage, keep = usable) =>
    page.results.filter(keep).map((raw) => {
      const movie = toMovie(raw);
      if (!byId.has(movie.id)) byId.set(movie.id, movie);
      return movie.id;
    });

  const localFound = (await localLookups).flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));

  const rows: CatalogRows = {
    trending: ids(trending),
    trendingMY: ids(trendingMY, usableNoOverview),
    // Older local films may lack a poster or English synopsis; the fallback card covers that.
    localFavs: [...new Set(ids({ results: localFound }, (m) => !!m.release_date))],
    genres: Object.fromEntries(genreNames.map((name, i) => [name, ids(genrePages[i])])),
    topRated: ids(topRated),
  };
  // Map keeps insertion order: trending first, then genres, then top rated.
  return { movies: [...byId.values()], pool: [...byId.keys()], rows };
}

export async function fetchTrendingToday(signal?: AbortSignal) {
  const page = await get<TmdbPage>('/trending/movie/day', {}, signal);
  return page.results.filter(usable).map(toMovie);
}

export async function searchMovies(query: string, signal?: AbortSignal) {
  const page = await get<TmdbPage>('/search/movie', { query, include_adult: 'false' }, signal);
  return page.results.filter((m) => m.release_date).map(toMovie);
}

/** One movie by id, with genres and runtime. Null if TMDB doesn't have it. */
export async function fetchMovie(movieId: string, signal?: AbortSignal): Promise<Movie | null> {
  const id = tmdbId(movieId);
  if (!id) return null;
  try {
    return toMovie(await get<TmdbMovie>(`/movie/${id}`, {}, signal));
  } catch (err) {
    if (err instanceof TmdbError && err.status === 404) return null;
    throw err;
  }
}

export async function fetchRuntime(movieId: string, signal?: AbortSignal) {
  const id = tmdbId(movieId);
  if (!id) return null;
  const details = await get<TmdbMovie>(`/movie/${id}`, {}, signal);
  return details.runtime ?? null;
}
