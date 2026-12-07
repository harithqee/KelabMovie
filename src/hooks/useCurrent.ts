import { useMemo } from 'react';
import { deckId, deckKey, useStore } from '../store/useStore';
import type { GroupVotes } from '../types';

const EMPTY_VOTES: GroupVotes = {};

export const useCurrentUser = () => useStore((s) => s.users.find((u) => u.id === s.currentUserId) ?? s.users[0]);

export const useCurrentGroup = () => useStore((s) => s.groups.find((g) => g.id === s.currentGroupId) ?? null);

export const useGroupVotes = () =>
  useStore((s) => (s.currentGroupId ? s.votes[s.currentGroupId] : undefined)) ?? EMPTY_VOTES;

/** Votes in the deck being swiped: the open group's, or the user's solo deck. */
export const useDeckVotes = () => useStore((s) => s.votes[deckId(s)]) ?? EMPTY_VOTES;

export type DeckStatus = 'available' | 'queued' | 'swiped';

export const useDeckStatus = (movieId: string): DeckStatus =>
  useStore((s) => {
    const gid = deckId(s);
    if (s.votes[gid]?.[s.currentUserId]?.[movieId]) return 'swiped';
    if (s.deckQueue[deckKey(gid, s.currentUserId)]?.includes(movieId)) return 'queued';
    return 'available';
  });

export const useInMyWishlist = (movieId: string) =>
  useStore((s) => (s.wishlists[s.currentUserId] ?? []).includes(movieId));

/** Members of the current group (current user first) with their wishlist ids. Just the current user when not in a group. */
export function useGroupWishlists() {
  const users = useStore((s) => s.users);
  const wishlists = useStore((s) => s.wishlists);
  const currentUserId = useStore((s) => s.currentUserId);
  const group = useCurrentGroup();
  return useMemo(() => {
    const members = users.filter((u) => (group ? group.memberIds.includes(u.id) : u.id === currentUserId));
    members.sort((a, b) => (a.id === currentUserId ? -1 : b.id === currentUserId ? 1 : 0));
    return members.map((user) => ({ user, ids: wishlists[user.id] ?? [] }));
  }, [users, wishlists, currentUserId, group]);
}

/** Everyone who shares at least one group with the current user (not including them). */
export function useContacts() {
  const users = useStore((s) => s.users);
  const groups = useStore((s) => s.groups);
  const me = useStore((s) => s.currentUserId);
  return useMemo(() => {
    const ids = new Set(groups.filter((g) => g.memberIds.includes(me)).flatMap((g) => g.memberIds));
    ids.delete(me);
    return users.filter((u) => ids.has(u.id));
  }, [users, groups, me]);
}

/** Resolves after `ms`, used to show loading states on fake async actions. */
export const wait = (ms = 450) => new Promise((r) => window.setTimeout(r, ms));
