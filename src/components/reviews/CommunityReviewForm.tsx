import { useEffect, useId, useState, type FormEvent } from 'react';
import { useCurrentUser, wait } from '../../hooks/useCurrent';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { Button } from '../Button';
import { PeoplePicker } from '../PeoplePicker';
import { StarRatingInput } from '../Stars';

const MAX_LENGTH = 1000;

/** Write, edit or delete the current user's public review of a movie. */
export function CommunityReviewForm({ movieId, movieTitle, onDone }: { movieId: string; movieTitle: string; onDone: () => void }) {
  const me = useCurrentUser();
  const existing = useStore((s) => s.communityReviews.find((r) => r.movieId === movieId && r.userId === s.currentUserId));
  const save = useStore((s) => s.saveCommunityReview);
  const remove = useStore((s) => s.deleteCommunityReview);
  const showToast = useUI((s) => s.showToast);
  const uid = useId();

  const [stars, setStars] = useState(existing?.stars ?? 0);
  const [text, setText] = useState(existing?.text ?? '');
  const [spoilers, setSpoilers] = useState(existing?.spoilers ?? false);
  const [withIds, setWithIds] = useState<string[]>(existing?.withUserIds ?? []);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Switching user loads that user's review (or a blank form).
  useEffect(() => {
    setStars(existing?.stars ?? 0);
    setText(existing?.text ?? '');
    setSpoilers(existing?.spoilers ?? false);
    setWithIds(existing?.withUserIds ?? []);
    setError('');
    setConfirmDelete(false);
  }, [me.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (stars < 1) {
      setError('Pick a rating from 1 to 5 stars.');
      return;
    }
    setError('');
    setSaving(true);
    await wait();
    save(movieId, stars, text, spoilers, withIds);
    setSaving(false);
    showToast(existing ? `Updated your review of ${movieTitle}` : `Posted your review of ${movieTitle}`);
    onDone();
  };

  const onDelete = () => {
    if (!existing) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    remove(existing.id);
    showToast(`Deleted your review of ${movieTitle}`);
    onDone();
  };

  const errorId = `${uid}-error`;

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-md border border-text-secondary/40 bg-surface-base p-6">
      <p className="text-sm">
        {existing ? 'Editing your review' : 'Your review'} as <strong>{me.name}</strong> · everyone can read it
      </p>
      <StarRatingInput name={`${uid}-stars`} value={stars} onChange={setStars} errorId={error ? errorId : undefined} />
      <div>
        <label htmlFor={`${uid}-text`} className="text-sm font-bold">
          Review <span className="font-normal text-text-secondary">(optional)</span>
        </label>
        <textarea
          id={`${uid}-text`}
          value={text}
          rows={4}
          maxLength={MAX_LENGTH}
          onChange={(e) => setText(e.target.value)}
          placeholder="What did you think?"
          className="mt-2 w-full resize-y rounded-sm border border-text-secondary bg-surface-strong p-5 text-sm text-text-primary placeholder:text-text-secondary hover:border-text-primary"
        />
        <p className="text-right text-sm text-text-secondary">
          {text.length}/{MAX_LENGTH}
        </p>
      </div>
      <PeoplePicker legend="Who did you watch it with?" hint="Optional. They’ll be shown on your review." value={withIds} onChange={setWithIds} />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" checked={spoilers} onChange={(e) => setSpoilers(e.target.checked)} className="h-5 w-5 accent-accent" />
        Contains spoilers (hide the text until someone chooses to read it)
      </label>
      {error && (
        <p id={errorId} role="alert" className="text-sm font-bold">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-5">
        <Button type="submit" loading={saving} icon={null}>
          {existing ? 'Update review' : 'Post review'}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        {existing && (
          <Button variant="ghost" onClick={onDelete} className="ml-auto">
            {confirmDelete ? 'Tap again to delete' : 'Delete review'}
          </Button>
        )}
      </div>
    </form>
  );
}
