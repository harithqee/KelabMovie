export interface Movie {
  id: string;
  title: string;
  year: number;
  genres: string[];
  runtime: number | null; // minutes; null until looked up (TMDB lists omit it)
  rating: number; // 0-10
  synopsis: string;
  poster: string;
  backdrop: string;
}

export interface User {
  id: string;
  name: string;
  /** Profile photo as a small JPEG data URL (resized on upload). */
  avatar?: string;
  /** Short caption shown under the name on their profile. */
  bio?: string;
  /** Up to 4 favourite films (movie ids), in display order. */
  favourites?: string[];
}

export interface Group {
  id: string;
  name: string;
  code: string; // 6 characters
  memberIds: string[];
  /** The only member who can change the group's name, description and photo. Set to the creator. */
  adminId: string;
  description?: string;
  /** Group picture as a small JPEG data URL (resized on upload). */
  photo?: string;
}

export type GroupDetails = Partial<Pick<Group, 'name' | 'description'>> & { photo?: string | null };

export type Vote = 'like' | 'skip';

/** userId -> movieId -> vote, for one group */
export type GroupVotes = Record<string, Record<string, Vote>>;

/** A public review anyone can read (Letterboxd-style), not tied to a group. One per user per movie. */
export interface CommunityReview {
  id: string;
  movieId: string;
  userId: string;
  stars: number; // 1-5
  text: string;
  spoilers: boolean;
  /** People the reviewer watched it with (optional; older reviews don't have it). */
  withUserIds?: string[];
  createdAt: string; // ISO, updated when edited
  likes: string[]; // userIds who liked the review
}

export interface Review {
  userId: string;
  stars: number; // 1-5
  text: string;
  date: string; // ISO
}
