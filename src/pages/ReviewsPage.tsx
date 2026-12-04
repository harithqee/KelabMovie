import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, Page } from '../components/Page';
import { ReviewCard } from '../components/reviews/ReviewCard';
import { useLookup, usePendingCount } from '../hooks/useCatalogData';
import { SkeletonMediaCard, SkeletonStatus } from '../components/Skeleton';
import { useStore } from '../store/useStore';

const SORTS = [
  { id: 'recent', label: 'Recent' },
  { id: 'popular', label: 'Most liked' },
] as const;
type SortId = (typeof SORTS)[number]['id'];

/** Letterboxd-style feed of everyone's public reviews. */
export default function ReviewsPage() {
  const [params, setParams] = useSearchParams();
  const sort: SortId = params.get('sort') === 'popular' ? 'popular' : 'recent';
  const friendsOnly = params.get('people') === 'groups';
  const reviews = useStore((s) => s.communityReviews);
  const groups = useStore((s) => s.groups);
  const me = useStore((s) => s.currentUserId);
  const lookup = useLookup();

  const friendIds = useMemo(
    () => new Set(groups.filter((g) => g.memberIds.includes(me)).flatMap((g) => g.memberIds)),
    [groups, me],
  );

  const visible = useMemo(() => {
    const list = reviews.filter((r) => lookup[r.movieId] && (!friendsOnly || friendIds.has(r.userId)));
    return sort === 'popular' ? [...list].sort((a, b) => b.likes.length - a.likes.length || b.createdAt.localeCompare(a.createdAt)) : list;
  }, [reviews, lookup, friendsOnly, friendIds, sort]);

  const loadingCount = usePendingCount(
    useMemo(() => reviews.filter((r) => !friendsOnly || friendIds.has(r.userId)).map((r) => r.movieId), [reviews, friendsOnly, friendIds]),
  );

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <Page title="Reviews" subtitle="What everyone is saying. Open any movie and choose “Write a review” to add yours.">
      <div className="flex flex-wrap items-center gap-5">
        <div role="group" aria-label="Sort reviews" className="inline-flex rounded-full bg-surface-strong p-1">
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={sort === s.id}
              onClick={() => setParam('sort', s.id === 'recent' ? null : s.id)}
              className={`min-h-11 rounded-full px-6 text-sm font-bold transition-colors duration-instant ${
                sort === s.id ? 'bg-text-primary text-surface-base' : 'text-text-primary hover:bg-text-primary/10 active:bg-text-primary/20'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" checked={friendsOnly} onChange={(e) => setParam('people', e.target.checked ? 'groups' : null)} className="h-5 w-5 accent-accent" />
          Only people in my groups
        </label>
      </div>

      <div className="mt-8">
        {loadingCount > 0 && <SkeletonStatus label="Loading reviews" />}
        {visible.length === 0 && loadingCount === 0 ? (
          <EmptyState
            title="No reviews yet"
            text={friendsOnly ? 'Nobody in your groups has posted a review yet.' : 'Be the first: open any movie and choose “Write a review”.'}
            action={{ to: '/', label: 'Browse movies' }}
          />
        ) : (
          <ul className="grid gap-5 lg:grid-cols-2">
            {visible.map((r) => (
              <li key={r.id}>
                <ReviewCard review={r} movie={lookup[r.movieId]} />
              </li>
            ))}
            {Array.from({ length: loadingCount }, (_, i) => (
              <li key={`loading-${i}`}>
                <SkeletonMediaCard />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Page>
  );
}
