import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { CheckIcon, ChevronRightIcon, PencilIcon, PlusIcon, ShareIcon } from '../components/Icons';
import { MovieImage } from '../components/MovieImage';
import { EmptyState, Page } from '../components/Page';
import { AvatarEditor } from '../components/profile/AvatarEditor';
import { FavouriteFilms } from '../components/profile/FavouriteFilms';
import { ShareProfileModal } from '../components/profile/ShareProfileModal';
import { ReviewCard } from '../components/reviews/ReviewCard';
import { SkeletonMediaCard, SkeletonStatus } from '../components/Skeleton';
import { Stars } from '../components/Stars';
import { useLookup, usePendingCount } from '../hooks/useCatalogData';
import { useCurrentUser } from '../hooks/useCurrent';
import { useTasteMatchWith } from '../hooks/useTasteMatches';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { Group, Movie, Review, User } from '../types';

interface Entry {
  movie: Movie;
  group: Group;
  review?: Review;
}

/** /profile = your own (view mode, with Edit profile). /profile/:userId = anyone's (view only). */
export default function ProfilePage() {
  const { userId } = useParams();
  const me = useCurrentUser();
  const target = useStore((s) => (userId ? s.users.find((u) => u.id === userId) : undefined));

  if (userId === me.id) return <Navigate to="/profile" replace />;
  if (userId && !target) {
    return (
      <Page title="Profile">
        <EmptyState title="Profile not found" text="This person doesn’t exist or isn’t on Kelab Movie any more." action={{ to: '/reviews', label: 'Back to reviews' }} />
      </Page>
    );
  }
  // Keyed by user, so switching account leaves edit mode.
  return <ProfileView key={(target ?? me).id} user={target ?? me} isMe={!target} />;
}

function ProfileView({ user, isMe }: { user: User; isMe: boolean }) {
  const me = useCurrentUser();
  const groups = useStore((s) => s.groups);
  const watched = useStore((s) => s.watched);
  const reviews = useStore((s) => s.reviews);
  const allPublic = useStore((s) => s.communityReviews);
  const openDetails = useUI((s) => s.openDetails);
  const lookup = useLookup();

  const theirGroups = groups.filter((g) => g.memberIds.includes(user.id));
  // On someone else's profile, only show watch history from groups you're both in.
  const visibleGroups = isMe ? theirGroups : theirGroups.filter((g) => g.memberIds.includes(me.id));
  const entries = useMemo<Entry[]>(
    () =>
      visibleGroups.flatMap((g) =>
        (watched[g.id] ?? []).flatMap((id) => {
          const movie = lookup[id];
          return movie ? [{ movie, group: g, review: reviews[g.id]?.[id]?.find((r) => r.userId === user.id) }] : [];
        }),
      ),
    [visibleGroups, watched, reviews, user.id, lookup],
  );
  const publicReviews = useMemo(() => allPublic.filter((r) => r.userId === user.id && lookup[r.movieId]), [allPublic, user.id, lookup]);
  const reviewsLoading = usePendingCount(useMemo(() => allPublic.filter((r) => r.userId === user.id).map((r) => r.movieId), [allPublic, user.id]));
  const watchedLoading = usePendingCount(useMemo(() => visibleGroups.flatMap((g) => watched[g.id] ?? []), [visibleGroups, watched]));
  const likesReceived = publicReviews.reduce((sum, r) => sum + r.likes.length, 0);
  const following = useStore((s) => s.following);
  const toggleFollow = useStore((s) => s.toggleFollow);
  const showToast = useUI((s) => s.showToast);
  const followerCount = Object.values(following).filter((ids) => ids.includes(user.id)).length;
  const followingCount = following[user.id]?.length ?? 0;
  const iFollow = !isMe && (following[me.id] ?? []).includes(user.id);
  const onFollow = () => {
    const now = toggleFollow(user.id);
    showToast(now ? `You're following ${user.name}` : `Unfollowed ${user.name}`);
  };
  const sharedGroups = isMe ? [] : visibleGroups;

  const your = isMe ? 'Your' : `${user.name}’s`;
  // Owner-only edit mode: photo, name and favourite films become editable.
  const [editing, setEditing] = useState(false);
  const canEdit = isMe && editing;
  const [sharing, setSharing] = useState(false);
  const shareButton = (
    <Button variant="ghost" icon={<ShareIcon width={18} height={18} />} onClick={() => setSharing(true)}>
      Share profile
    </Button>
  );

  return (
    <Page title={isMe ? 'Profile' : `${user.name}’s profile`}>
      <div className="flex flex-col gap-5">
        {!canEdit && <Avatar name={user.name} src={user.avatar} size="xl" />}
        <div>
          <p className="text-lg font-bold">{user.name}</p>
          <p className="text-sm text-text-secondary">
            <strong className="text-text-primary">{followerCount}</strong> {followerCount === 1 ? 'follower' : 'followers'} ·{' '}
            <strong className="text-text-primary">{followingCount}</strong> following
          </p>
          {user.bio && <p className="mt-3 max-w-xl whitespace-pre-line text-sm">{user.bio}</p>}
          <p className="mt-3 text-sm text-text-secondary">
            {publicReviews.length} public {publicReviews.length === 1 ? 'review' : 'reviews'} · {likesReceived} {likesReceived === 1 ? 'like' : 'likes'} ·{' '}
            {theirGroups.length} {theirGroups.length === 1 ? 'group' : 'groups'}
          </p>
          {sharedGroups.length > 0 && <p className="mt-1 text-sm">In {sharedGroups.map((g) => g.name).join(', ')} with you</p>}
        </div>
        {isMe ? (
          canEdit ? (
            <div className="rounded-md bg-surface-strong p-7">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <h2 className="text-md font-bold">Edit profile</h2>
                <Button type="submit" form="profile-details" size="sm" icon={<CheckIcon width={16} height={16} />}>
                  Save changes
                </Button>
              </div>
              <div className="mt-6">
                <AvatarEditor />
              </div>
              <DetailsForm onSaved={() => setEditing(false)} />
              <p className="mt-6 text-sm text-text-secondary">You can also add or remove favourite films below while editing.</p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-5">
              <Button variant="ghost" icon={<PencilIcon width={18} height={18} />} onClick={() => setEditing(true)}>
                Edit profile
              </Button>
              {shareButton}
            </div>
          )
        ) : (
          <div className="flex flex-wrap gap-5">
            <Button
              variant={iFollow ? 'ghost' : 'accent'}
              icon={iFollow ? <CheckIcon /> : <PlusIcon />}
              aria-pressed={iFollow}
              onClick={onFollow}
              className={iFollow ? 'border-accent' : ''}
            >
              {iFollow ? 'Following' : 'Follow'}
            </Button>
            {shareButton}
          </div>
        )}
      </div>

      {!canEdit && <MatchBanner user={user} isMe={isMe} />}
      {sharing && <ShareProfileModal user={user} isMe={isMe} onClose={() => setSharing(false)} />}

      <div className="mt-12">
        <FavouriteFilms userId={user.id} editable={canEdit} isMe={isMe} />
      </div>

      <section aria-labelledby="public-reviews-heading" className="mt-12">
        <h2 id="public-reviews-heading" className="text-md font-bold">
          {your} reviews <span className="font-normal text-text-secondary">({publicReviews.length})</span>
        </h2>
        {reviewsLoading > 0 && <SkeletonStatus label="Loading reviews" />}
        {publicReviews.length === 0 && reviewsLoading === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">
            {isMe ? (
              <>
                You haven’t posted a public review yet. Open any movie and choose “Write a review”. Everyone can read it on the{' '}
                <Link to="/reviews" className="rounded-xs text-text-primary underline hover:text-accent">
                  Reviews
                </Link>{' '}
                page.
              </>
            ) : (
              `${user.name} hasn’t posted a public review yet.`
            )}
          </p>
        ) : (
          <ul className="mt-5 grid gap-5 lg:grid-cols-2">
            {publicReviews.map((r) => (
              <li key={r.id}>
                <ReviewCard review={r} movie={lookup[r.movieId]} />
              </li>
            ))}
            {Array.from({ length: reviewsLoading }, (_, i) => (
              <li key={`loading-${i}`}>
                <SkeletonMediaCard />
              </li>
            ))}
          </ul>
        )}
      </section>

      {(isMe || entries.length > 0 || watchedLoading > 0) && (
        <section aria-labelledby="watched-heading" className="mt-12">
          <h2 id="watched-heading" className="text-md font-bold">
            {isMe ? 'Watched & group reviews' : 'Watched with you'}
          </h2>
          {watchedLoading > 0 && <SkeletonStatus label="Loading watched movies" />}
          {entries.length === 0 && watchedLoading === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">
              Nothing watched yet. Matches you mark as watched on your{' '}
              <Link to="/watchlist" className="rounded-xs text-text-primary underline hover:text-accent">
                watchlist
              </Link>{' '}
              show up here.
            </p>
          ) : (
            <ul className="mt-5 grid gap-5 md:grid-cols-2">
              {entries.map(({ movie, group, review }) => (
                <li key={`${group.id}-${movie.id}`} className="flex gap-6 rounded-md bg-surface-strong p-5">
                  <button type="button" onClick={() => openDetails(movie.id)} aria-label={`More info about ${movie.title}`} className="w-20 shrink-0 rounded-xs">
                    <MovieImage src={movie.poster} alt="" title={movie.title} className="aspect-[2/3] w-full rounded-xs" />
                  </button>
                  <div className="min-w-0">
                    <h3 className="line-clamp-2 text-md font-bold leading-tight">{movie.title}</h3>
                    <p className="text-sm text-text-secondary">Watched with {group.name}</p>
                    {review ? (
                      <div className="mt-3 space-y-1">
                        <Stars value={review.stars} size={16} />
                        {review.text && <p className="text-sm">“{review.text}”</p>}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm">{isMe ? 'You haven’t' : `${user.name} hasn’t`} reviewed this with the group yet.</p>
                    )}
                  </div>
                </li>
              ))}
              {Array.from({ length: watchedLoading }, (_, i) => (
                <li key={`loading-${i}`}>
                  <SkeletonMediaCard />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </Page>
  );
}

const MAX_BIO = 150;

/** Display name and caption, saved together. */
function DetailsForm({ onSaved }: { onSaved: () => void }) {
  const user = useCurrentUser();
  const renameUser = useStore((s) => s.renameUser);
  const setBio = useStore((s) => s.setBio);
  const showToast = useUI((s) => s.showToast);
  const [name, setName] = useState(user.name);
  const [bio, setBioText] = useState(user.bio ?? '');
  const [error, setError] = useState('');
  useEffect(() => {
    setName(user.name);
    setBioText(user.bio ?? '');
  }, [user.name, user.bio]);

  const unchanged = name.trim() === user.name && bio.trim() === (user.bio ?? '');

  const onSave = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Your name can’t be empty.');
    setError('');
    if (!unchanged) {
      renameUser(name.trim());
      setBio(bio);
      showToast('Profile saved');
    }
    onSaved();
  };

  return (
    // Submitted by the "Save changes" button in the Edit profile header.
    <form id="profile-details" onSubmit={onSave} noValidate className="mt-8 max-w-xl space-y-6">
      <div>
        <label htmlFor="profile-name" className="text-sm">
          Display name
        </label>
        <input
          id="profile-name"
          value={name}
          maxLength={30}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? 'profile-name-error' : undefined}
          className="mt-2 w-full rounded-sm border border-text-secondary bg-surface-base px-5 py-3 text-sm hover:border-text-primary aria-[invalid=true]:border-accent"
        />
        {error && (
          <p id="profile-name-error" role="alert" className="mt-2 text-sm font-bold">
            {error}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="profile-bio" className="text-sm">
          Caption <span className="text-text-secondary">(optional)</span>
        </label>
        <textarea
          id="profile-bio"
          value={bio}
          maxLength={MAX_BIO}
          rows={3}
          onChange={(e) => setBioText(e.target.value)}
          placeholder="Horror at midnight, rom-coms on Sundays."
          aria-describedby="profile-bio-count"
          className="mt-2 w-full resize-none rounded-sm border border-text-secondary bg-surface-base px-5 py-3 text-sm placeholder:text-text-secondary hover:border-text-primary"
        />
        <p id="profile-bio-count" className="mt-1 text-right text-xs text-text-secondary">
          {bio.length}/{MAX_BIO}
        </p>
      </div>
    </form>
  );
}

/** Your profile: a way into Movie Match. Someone else's: how close your taste is to theirs. */
function MatchBanner({ user, isMe }: { user: User; isMe: boolean }) {
  const match = useTasteMatchWith(user.id);
  if (!isMe && !match) return null;
  return (
    <Link
      to={isMe ? '/match' : `/match?with=${user.id}`}
      className="mt-10 flex items-center gap-7 rounded-lg p-7 transition-opacity duration-instant hover:opacity-90"
      style={{ background: 'linear-gradient(120deg, #6b52dc 0%, #2a1f66 60%, #141414 100%)' }}
    >
      {match && <span className="font-display text-xl leading-none">{match.percent}%</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-md font-bold">{isMe ? 'Find your movie twin' : `${match!.label} with ${user.name}`}</span>
        <span className="block text-sm">
          {isMe ? 'See who on Kelab Movie has the taste closest to yours.' : 'See what you both love and what they’d pick for you.'}
        </span>
      </span>
      <ChevronRightIcon width={24} height={24} aria-hidden />
    </Link>
  );
}
