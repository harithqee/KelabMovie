import { useEffect, useId, useState, type FormEvent } from 'react';
import { useCurrentGroup, useCurrentUser, wait } from '../hooks/useCurrent';
import { averageStars } from '../lib/movies';
import { useStore } from '../store/useStore';
import type { Review } from '../types';
import { Button } from './Button';
import { CheckIcon } from './Icons';
import { StarRatingInput, Stars } from './Stars';

const EMPTY: Review[] = [];

function useMovieReviews(movieId: string) {
  return useStore((s) => (s.currentGroupId ? s.reviews[s.currentGroupId]?.[movieId] : undefined)) ?? EMPTY;
}

/** Every member's review plus the group's average. */
export function GroupReviews({ movieId }: { movieId: string }) {
  const group = useCurrentGroup();
  const reviews = useMovieReviews(movieId);
  const users = useStore((s) => s.users);
  const avg = averageStars(reviews);
  const nameOf = (id: string) => users.find((u) => u.id === id)?.name ?? 'Former member';

  return (
    <section aria-labelledby={`reviews-${movieId}`}>
      <div className="flex flex-wrap items-center gap-5">
        <h3 id={`reviews-${movieId}`} className="text-md font-bold">
          {group ? `${group.name} reviews` : 'Group reviews'}
        </h3>
        {avg !== null && (
          <p className="flex items-center gap-3 text-sm">
            <Stars value={avg} />
            <span>
              <strong>{avg.toFixed(1)}</strong> average from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
            </span>
          </p>
        )}
      </div>
      {reviews.length === 0 ? (
        <p className="mt-3 text-sm text-text-secondary">No reviews yet. Watch it together, then review it from your Watchlist.</p>
      ) : (
        <ul className="mt-5 space-y-5">
          {reviews.map((r) => (
            <li key={r.userId} className="rounded-md bg-surface-base p-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-bold">{nameOf(r.userId)}</span>
                <Stars value={r.stars} size={16} />
              </div>
              {r.text && <p className="mt-2 text-sm">{r.text}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The current user's review form for a movie. */
export function ReviewForm({ movieId }: { movieId: string }) {
  const user = useCurrentUser();
  const reviews = useMovieReviews(movieId);
  const saveReview = useStore((s) => s.saveReview);
  const existing = reviews.find((r) => r.userId === user.id);
  const [stars, setStars] = useState(existing?.stars ?? 0);
  const [text, setText] = useState(existing?.text ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const uid = useId();
  const errorId = `${uid}-error`;

  // Reset when switching user.
  useEffect(() => {
    setStars(existing?.stars ?? 0);
    setText(existing?.text ?? '');
    setError('');
    setSaved(false);
  }, [user.id, movieId]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (stars < 1) {
      setError('Pick a rating from 1 to 5 stars.');
      return;
    }
    setError('');
    setSaving(true);
    await wait();
    saveReview(movieId, stars, text);
    setSaving(false);
    setSaved(true);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-md border border-text-secondary/40 p-7">
      <p className="text-sm">
        Reviewing as <strong>{user.name}</strong>
      </p>
      <StarRatingInput name={`${uid}-stars`} value={stars} onChange={(n) => { setStars(n); setSaved(false); }} errorId={error ? errorId : undefined} />
      <div>
        <label htmlFor={`${uid}-text`} className="text-sm font-bold">
          Short review <span className="font-normal text-text-secondary">(optional)</span>
        </label>
        <textarea
          id={`${uid}-text`}
          value={text}
          maxLength={280}
          rows={3}
          onChange={(e) => { setText(e.target.value); setSaved(false); }}
          placeholder="What did you think?"
          className="mt-2 w-full resize-y rounded-sm border border-text-secondary bg-surface-base p-5 text-sm text-text-primary placeholder:text-text-secondary hover:border-text-primary"
        />
        <p className="text-right text-sm text-text-secondary">{text.length}/280</p>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-bold text-text-primary">
          <span className="text-accent">⚠</span> {error}
        </p>
      )}
      <div className="flex items-center gap-5">
        <Button type="submit" loading={saving} icon={null}>
          {existing ? 'Update review' : 'Save review'}
        </Button>
        <p role="status" className="flex items-center gap-2 text-sm">
          {saved && (
            <>
              <CheckIcon className="text-accent" /> Saved
            </>
          )}
        </p>
      </div>
    </form>
  );
}
