import data from '../data/movies.json';
import type { Movie } from '../types';
import { ROW_GENRES, type CatalogRows } from './tmdb';

// The 30 sample movies, used when no TMDB key is set or TMDB can't be reached.
const movies = data as Movie[];

const rows: CatalogRows = {
  trending: [],
  trendingMY: [],
  localFavs: [],
  topRated: [],
  genres: Object.fromEntries(Object.keys(ROW_GENRES).map((g) => [g, movies.filter((m) => m.genres.includes(g)).map((m) => m.id)])),
};

export const localCatalog = {
  record: Object.fromEntries(movies.map((m) => [m.id, m])) as Record<string, Movie>,
  pool: movies.map((m) => m.id),
  rows,
};
