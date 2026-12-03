import { useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import type { CommunityReview } from '../../types';
import { Button } from '../Button';
import { StarIcon } from '../Icons';
import { Stars } from '../Stars';
import { CommunityReviewForm } from './CommunityReviewForm';
import { ReviewCard } from './ReviewCard';

const EMPTY: CommunityReview[] = [];

/** Public reviews for one movie (used in the movie details window). */
export function CommunityReviews({ movieId, movieTitle }: { movieId: string; movieTitle: string }) {
  const all = useStore((s) => s.communityReviews) ?? EMPTY;
  const me = useStore((s) => s.currentUserId);
  // Opened via "Write your review" (e.g. from a favourite): start with the form showing.
  const writeIntent = useUI((s) => s.detailsWriteReview);
  const [writing, setWriting] = useState(writeIntent);

  const reviews = useMemo(() => all.filter((r) => r.movieId === movieId), [all, movieId]);
  const mine = reviews.find((r) => r.userId === me);
  // Your own review first, then the most liked.
  const sorted = useMemo(
    () => [...reviews].sort((a, b) => Number(b.userId === me) - Number(a.userId === me) || b.likes.length - a.likes.length),
    [reviews, me],
  );
  const avg = reviews.length ? reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length : null;

  return (
    <section aria-labelledby={`community-${movieId}`}>
      <div className="flex flex-wrap items-center gap-5">
        <h3 id={`community-${movieId}`} className="text-md font-bold">
          Reviews from everyone
        </h3>
        {avg !== null && (
          <p className="flex items-center gap-3 text-sm">
            <Stars value={avg} />
            <span>
              <strong>{avg.toFixed(1)}</strong> from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
            </span>
          </p>
        )}
        {!writing && (
          <Button size="sm" variant={mine ? 'secondary' : 'primary'} icon={<StarIcon />} onClick={() => setWriting(true)} className="ml-auto">
            {mine ? 'Edit your review' : 'Write a review'}
          </Button>
        )}
      </div>

      {writing && (
        <div className="mt-5">
          <CommunityReviewForm movieId={movieId} movieTitle={movieTitle} onDone={() => setWriting(false)} />
        </div>
      )}

      {sorted.length === 0 ? (
        !writing && <p className="mt-3 text-sm text-text-secondary">No reviews yet. Be the first to review {movieTitle}.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {sorted.map((r) => (
            <li key={r.id}>
              <ReviewCard review={r} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
