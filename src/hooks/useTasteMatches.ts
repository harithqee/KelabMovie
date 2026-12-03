import { useMemo } from 'react';
import { buildTasteProfile, compareTaste, hasTaste, type TasteMatch, type TasteProfile } from '../lib/taste';
import { useStore } from '../store/useStore';
import { useLookup } from './useCatalogData';
import { useCurrentUser } from './useCurrent';

export interface TasteMatches {
  me: TasteProfile;
  /** Everyone else with enough history to compare, best match first. */
  matches: TasteMatch[];
}

/** Compares the current user's taste with every other user. */
export function useTasteMatches(): TasteMatches {
  const me = useCurrentUser();
  const users = useStore((s) => s.users);
  const votes = useStore((s) => s.votes);
  const wishlists = useStore((s) => s.wishlists);
  const communityReviews = useStore((s) => s.communityReviews);
  const reviews = useStore((s) => s.reviews);
  const lookup = useLookup();

  return useMemo(() => {
    const src = { votes, wishlists, communityReviews, reviews };
    const mine = buildTasteProfile(me, src, lookup);
    const matches = users
      .filter((u) => u.id !== me.id)
      .map((u) => ({ u, p: buildTasteProfile(u, src, lookup) }))
      .filter(({ p }) => hasTaste(p))
      .map(({ u, p }) => compareTaste(mine, p, u))
      .sort((a, b) => b.percent - a.percent || b.shared.length - a.shared.length);
    return { me: mine, matches };
  }, [me, users, votes, wishlists, communityReviews, reviews, lookup]);
}

/** One person's match with the current user, or null if either side has no history yet. */
export function useTasteMatchWith(userId: string): TasteMatch | null {
  const { me, matches } = useTasteMatches();
  return hasTaste(me) ? (matches.find((m) => m.user.id === userId) ?? null) : null;
}
