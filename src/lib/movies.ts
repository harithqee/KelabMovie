import type { Group, GroupVotes, Movie, Review } from '../types';

export function formatRuntime(minutes: number | null) {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/** "2023 · 1h 58m · Action, Sci-Fi", skipping anything unknown. */
export function movieMeta(movie: Movie, withGenres = true) {
  return [movie.year || '', formatRuntime(movie.runtime), withGenres ? movie.genres.join(', ') : ''].filter(Boolean).join(' · ');
}

export function isMatch(group: Group, votes: GroupVotes | undefined, movieId: string) {
  return group.memberIds.length > 0 && group.memberIds.every((id) => votes?.[id]?.[movieId] === 'like');
}

/** Movies every member liked, looked up from the votes (not the current lists). */
export function matchedMovies(group: Group | null, votes: GroupVotes | undefined, lookup: Record<string, Movie>) {
  if (!group || group.memberIds.length === 0) return [];
  const firstMemberVotes = votes?.[group.memberIds[0]] ?? {};
  return Object.keys(firstMemberVotes)
    .filter((id) => isMatch(group, votes, id))
    .map((id) => lookup[id])
    .filter((m): m is Movie => !!m);
}

export function likeCount(group: Group, votes: GroupVotes | undefined, movieId: string) {
  return group.memberIds.filter((id) => votes?.[id]?.[movieId] === 'like').length;
}

/**
 * Share of the group that liked the movie. Before anyone has voted on it,
 * falls back to the movie's rating (7.8 -> 78%). Null when there's neither
 * (e.g. an unreleased movie with no ratings yet).
 */
export function matchPercent(movie: Movie, group: Group | null, votes: GroupVotes | undefined) {
  if (group) {
    const voted = group.memberIds.filter((id) => votes?.[id]?.[movie.id]).length;
    if (voted > 0) return Math.round((likeCount(group, votes, movie.id) / group.memberIds.length) * 100);
  }
  return movie.rating > 0 ? Math.round(movie.rating * 10) : null;
}

export function averageStars(reviews: Review[] | undefined) {
  if (!reviews?.length) return null;
  return reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length;
}
