import type { CommunityReview, Movie, Review, User, Vote } from '../types';

/**
 * Taste matching ("Movie Twin"): turns everything a person has done in the app into
 * one score per movie, then compares two people by the movies and genres they lean towards.
 */

/** How much each signal counts towards a movie's score. */
const WEIGHTS = {
  favourite: 3,
  like: 1,
  skip: -1,
  wishlist: 0.5,
  /** Per star above (or below) 3, from public and group reviews. */
  perStar: 0.75,
};

export interface TasteSources {
  votes: Record<string, Record<string, Record<string, Vote>>>; // groupId -> userId -> movieId -> vote
  wishlists: Record<string, string[]>;
  communityReviews: CommunityReview[];
  reviews: Record<string, Record<string, Review[]>>; // groupId -> movieId -> reviews
}

export interface TasteProfile {
  userId: string;
  /** movieId -> score. Positive = into it, negative = not for them. */
  scores: Record<string, number>;
  /** genre -> share of their positive taste, 0-1, largest first. */
  genres: [string, number][];
  /** Number of movies with any signal. */
  signalCount: number;
}

export interface TasteMatch {
  user: User;
  /** 0-100, what we show. */
  percent: number;
  label: string;
  /** Movies both people are into, strongest first. */
  shared: string[];
  sharedGenres: string[];
  /** Movies they're into that you have no opinion on yet, strongest first. */
  recommendations: string[];
  /** A movie one of you liked and the other didn't. */
  clash?: { movieId: string; youLiked: boolean };
}

export function buildTasteProfile(user: User, src: TasteSources, lookup: Record<string, Movie>): TasteProfile {
  const scores: Record<string, number> = {};
  const add = (id: string, n: number) => (scores[id] = (scores[id] ?? 0) + n);

  for (const id of user.favourites ?? []) add(id, WEIGHTS.favourite);
  for (const groupVotes of Object.values(src.votes)) {
    for (const [id, v] of Object.entries(groupVotes[user.id] ?? {})) add(id, v === 'like' ? WEIGHTS.like : WEIGHTS.skip);
  }
  for (const id of src.wishlists[user.id] ?? []) add(id, WEIGHTS.wishlist);

  // One rating per movie: the public review wins over group reviews.
  const stars: Record<string, number> = {};
  for (const byMovie of Object.values(src.reviews)) {
    for (const [id, list] of Object.entries(byMovie)) {
      const mine = list.find((r) => r.userId === user.id);
      if (mine) stars[id] = mine.stars;
    }
  }
  for (const r of src.communityReviews) if (r.userId === user.id) stars[r.movieId] = r.stars;
  for (const [id, s] of Object.entries(stars)) add(id, (s - 3) * WEIGHTS.perStar);

  const genreTotals: Record<string, number> = {};
  for (const [id, score] of Object.entries(scores)) {
    const movie = lookup[id];
    if (!movie || score <= 0) continue;
    for (const g of movie.genres) genreTotals[g] = (genreTotals[g] ?? 0) + score / movie.genres.length;
  }
  const total = Object.values(genreTotals).reduce((a, b) => a + b, 0) || 1;
  const genres = Object.entries(genreTotals)
    .map(([g, v]): [string, number] => [g, v / total])
    .sort((a, b) => b[1] - a[1]);

  return { userId: user.id, scores, genres, signalCount: Object.keys(scores).length };
}

export const hasTaste = (p: TasteProfile) => Object.values(p.scores).some((s) => s > 0);

function cosine(a: Record<string, number>, b: Record<string, number>) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [k, v] of Object.entries(a)) {
    na += v * v;
    if (k in b) dot += v * b[k];
  }
  for (const v of Object.values(b)) nb += v * v;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function matchLabel(percent: number) {
  if (percent >= 85) return 'Movie soulmates';
  if (percent >= 70) return 'Same wavelength';
  if (percent >= 50) return 'Popcorn partners';
  if (percent >= 30) return 'Plot-twist pair';
  return 'Opposites attract';
}

export function compareTaste(me: TasteProfile, them: TasteProfile, user: User): TasteMatch {
  // Movies count a bit more than genres: sharing an actual film says more than liking the same shelf.
  const movieSim = Math.max(0, cosine(me.scores, them.scores));
  const genreSim = Math.max(0, cosine(Object.fromEntries(me.genres), Object.fromEntries(them.genres)));
  const raw = 0.55 * movieSim + 0.45 * genreSim;
  // A gentle curve so sparse histories don't read as strangers.
  const percent = Math.round(100 * Math.pow(raw, 0.7));

  const shared = Object.keys(me.scores)
    .filter((id) => me.scores[id] > 0 && (them.scores[id] ?? 0) > 0)
    .sort((a, b) => me.scores[b] + them.scores[b] - (me.scores[a] + them.scores[a]));

  const themTop = new Set(them.genres.slice(0, 4).map(([g]) => g));
  const sharedGenres = me.genres
    .slice(0, 4)
    .map(([g]) => g)
    .filter((g) => themTop.has(g));

  const recommendations = Object.keys(them.scores)
    .filter((id) => them.scores[id] > 0 && !(id in me.scores))
    .sort((a, b) => them.scores[b] - them.scores[a]);

  const clashId = Object.keys(me.scores).find((id) => id in them.scores && Math.sign(me.scores[id]) * Math.sign(them.scores[id]) < 0);

  return {
    user,
    percent,
    label: matchLabel(percent),
    shared,
    sharedGenres,
    recommendations,
    clash: clashId ? { movieId: clashId, youLiked: me.scores[clashId] > 0 } : undefined,
  };
}
