import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useCurrent';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import type { CommunityReview, Movie } from '../../types';
import { UserAvatar } from '../Avatar';
import { HeartIcon } from '../Icons';
import { MovieImage } from '../MovieImage';
import { Stars } from '../Stars';
import { PeopleLinks } from '../PeopleLinks';

export function formatReviewDate(iso: string) {
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

interface Props {
  review: CommunityReview;
  /** Feed view: show the movie's poster and title above the review. */
  movie?: Movie;
}

/** One public review: who, stars, date, text (hidden behind a button if it has spoilers) and likes. */
export function ReviewCard({ review, movie }: Props) {
  const me = useCurrentUser();
  const author = useStore((s) => s.users.find((u) => u.id === review.userId));
  const toggleLike = useStore((s) => s.toggleReviewLike);
  const openDetails = useUI((s) => s.openDetails);
  const [showSpoilers, setShowSpoilers] = useState(false);
  const mine = review.userId === me.id;
  const liked = review.likes.includes(me.id);
  const name = mine ? 'You' : (author?.name ?? 'Former member');

  return (
    <article className="flex gap-5 rounded-md bg-surface-strong p-6" aria-label={`Review of ${movie?.title ?? 'this movie'} by ${name}`}>
      {movie && (
        <button type="button" onClick={() => openDetails(movie.id)} aria-label={`More info about ${movie.title}`} className="w-16 shrink-0 self-start rounded-xs md:w-20">
          <MovieImage src={movie.poster} alt="" title={movie.title} className="aspect-[2/3] w-full rounded-xs" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        {movie && (
          <h3 className="line-clamp-2 text-md font-bold leading-tight">
            {movie.title} {movie.year > 0 && <span className="font-normal text-text-secondary">{movie.year}</span>}
          </h3>
        )}
        <div className={`flex flex-wrap items-center gap-3 ${movie ? 'mt-2' : ''}`}>
          <Link to={`/profile/${review.userId}`} aria-label={`${mine ? 'Your' : `${name}’s`} profile`} className="rounded-full">
            <UserAvatar userId={review.userId} />
          </Link>
          <span className="text-sm">
            Review by{' '}
            <Link to={`/profile/${review.userId}`} className="rounded-xs font-bold hover:text-accent hover:underline">
              {name}
            </Link>
          </span>
          <Stars value={review.stars} size={16} />
        </div>
        {review.withUserIds && review.withUserIds.length > 0 && (
          <p className="mt-2 text-sm">
            <span className="text-text-secondary">Watched with</span> <PeopleLinks ids={review.withUserIds} />
          </p>
        )}

        {review.text &&
          (review.spoilers && !showSpoilers ? (
            <p className="mt-3 text-sm">
              <span className="text-text-secondary">This review may contain spoilers.</span>{' '}
              <button type="button" onClick={() => setShowSpoilers(true)} className="rounded-xs font-bold underline hover:text-accent">
                Show review
              </button>
            </p>
          ) : (
            <p className="mt-3 whitespace-pre-wrap break-words text-sm">{review.text}</p>
          ))}

        <div className="mt-3 flex flex-wrap items-center gap-5 text-sm text-text-secondary">
          <span>{formatReviewDate(review.createdAt)}</span>
          {mine ? (
            <span className="inline-flex items-center gap-2">
              <HeartIcon width={16} height={16} />
              {review.likes.length} {review.likes.length === 1 ? 'like' : 'likes'}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => toggleLike(review.id)}
              aria-pressed={liked}
              aria-label={`${liked ? 'Unlike' : 'Like'} ${name}'s review. ${review.likes.length} ${review.likes.length === 1 ? 'like' : 'likes'}`}
              className={`-mx-2 inline-flex min-h-11 items-center gap-2 rounded-sm px-2 transition-colors duration-instant hover:text-text-primary active:bg-text-primary/10 ${
                liked ? 'font-bold text-accent hover:text-accent' : ''
              }`}
            >
              <HeartIcon width={16} height={16} />
              {liked ? 'Liked' : 'Like review'} · {review.likes.length}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
