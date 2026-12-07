import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { firebaseEnabled } from '../lib/firebase';
import { isMatch } from '../lib/movies';
import * as remote from '../lib/remote';
import type { CommunityReview, Group, GroupDetails, GroupVotes, Review, User, Vote } from '../types';

export type JoinResult = 'joined' | 'not-found' | 'already-member';

interface Data {
  users: User[];
  groups: Group[];
  currentUserId: string;
  currentGroupId: string | null;
  votes: Record<string, GroupVotes>; // groupId -> votes
  deckQueue: Record<string, string[]>; // "groupId:userId" -> movies added with "Add to swipe deck"
  watched: Record<string, string[]>; // groupId -> movieIds
  reviews: Record<string, Record<string, Review[]>>; // groupId -> movieId -> reviews
  /** Personal wishlist per user (newest first). Visible to everyone in that user's groups. */
  wishlists: Record<string, string[]>; // userId -> movieIds
  /** Public reviews from everyone, newest first. */
  communityReviews: CommunityReview[];
  /** userId -> ids of the people they follow. */
  following: Record<string, string[]>;
}

interface Actions {
  switchUser: (userId: string) => void;
  renameUser: (name: string) => void;
  /** Sets (data URL) or clears (null) the current user's profile photo. */
  setAvatar: (dataUrl: string | null) => void;
  /** Sets the current user's profile caption (empty clears it). */
  setBio: (bio: string) => void;
  /** Follows or unfollows someone as the current user. Returns true if now following. */
  toggleFollow: (userId: string) => boolean;
  /** Adds a favourite film. Returns false if it's already there or the 4 slots are full. */
  addFavourite: (movieId: string) => boolean;
  removeFavourite: (movieId: string) => void;
  switchGroup: (groupId: string) => void;
  createGroup: (name: string) => Group;
  /** Async because with Firebase the code is looked up on the server. */
  joinGroup: (code: string) => Promise<JoinResult>;
  /** Changes name, description or photo (null removes it). Only the group's admin can; returns false otherwise. */
  updateGroup: (groupId: string, details: GroupDetails) => boolean;
  /** Deletes the group for everyone, with its votes, reviews and watched list. Only the admin can; returns false otherwise. */
  deleteGroup: (groupId: string) => Promise<boolean>;
  /** Returns true when this vote completes a group match. */
  vote: (movieId: string, vote: Vote) => boolean;
  addToDeck: (movieId: string) => void;
  markWatched: (movieId: string) => void;
  saveReview: (movieId: string, stars: number, text: string) => void;
  /** Adds or removes a movie from the current user's wishlist. Returns true if it was added. */
  toggleWishlist: (movieId: string) => boolean;
  /** Creates or updates the current user's public review of a movie (moves it to the top of the feed). */
  saveCommunityReview: (movieId: string, stars: number, text: string, spoilers: boolean, withUserIds: string[]) => void;
  deleteCommunityReview: (reviewId: string) => void;
  toggleReviewLike: (reviewId: string) => void;
}

export const MAX_FAVOURITES = 4;

export const deckKey = (groupId: string, userId: string) => `${groupId}:${userId}`;

/** Where swipes go: the open group, or the user's own solo deck when they're not in one. */
export const deckId = (s: { currentGroupId: string | null }) => s.currentGroupId ?? remote.SOLO_DECK;

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(groups: Group[]) {
  let code = '';
  do {
    code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (groups.some((g) => g.code === code));
  return code;
}

const like = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, 'like' as Vote]));

// Demo data so every row has something in it on first load.
const seed: Data = {
  users: [
    { id: 'u1', name: 'Alex' },
    { id: 'u2', name: 'Sam' },
    { id: 'u3', name: 'Jordan' },
    { id: 'u4', name: 'Riley' },
  ],
  groups: [
    { id: 'g1', name: 'Family', code: 'FAM42X', memberIds: ['u1', 'u2', 'u3'], adminId: 'u1', description: 'Saturday night picks. No horror after 9pm.' },
    { id: 'g2', name: 'Movie Club', code: 'CLUB77', memberIds: ['u1', 'u4'], adminId: 'u4', description: 'One film a week, then we argue about it.' },
  ],
  following: { u2: ['u1', 'u3'], u3: ['u1'], u4: ['u2'] },
  currentUserId: 'u1',
  currentGroupId: 'g1',
  votes: {
    g1: {
      u1: like(['m03', 'm12', 'm09']),
      u2: { ...like(['m03', 'm12', 'm07', 'm15', 'm01', 'm05']), m04: 'skip' },
      u3: like(['m03', 'm12', 'm07', 'm15', 'm01', 'm20', 'm25']),
    },
    g2: { u4: like(['m25', 'm13']) },
  },
  deckQueue: {},
  watched: { g1: ['m03'] },
  // Sample-movie wishlists for the demo (they don't resolve when TMDB is connected).
  wishlists: { u2: ['m20', 'm25', 'm02'], u3: ['m17', 'm29', 'm20'] },
  // Sample-movie reviews for the demo (they don't show when TMDB is connected).
  communityReviews: [
    { id: 'seed-r1', movieId: 'm20', userId: 'u4', stars: 5, text: 'Gorgeous from start to finish. The glass animals scene alone is worth it.', spoilers: false, createdAt: '2026-11-29T20:00:00.000Z', likes: ['u2', 'u3'] },
    { id: 'seed-r2', movieId: 'm25', userId: 'u3', stars: 4, text: 'Slow first half, but the ending made me sit in silence for a while.', spoilers: false, createdAt: '2026-11-27T22:30:00.000Z', likes: ['u4'] },
    { id: 'seed-r3', movieId: 'm03', userId: 'u2', stars: 4, text: 'The syrup heist plan actually works, which is the best twist of the year.', spoilers: true, createdAt: '2026-11-21T19:15:00.000Z', likes: [] },
  ],
  reviews: {
    g1: {
      m03: [
        { userId: 'u2', stars: 4, text: 'Silly in the best way. The syrup chase had us crying.', date: '2026-11-20T20:00:00.000Z' },
        { userId: 'u3', stars: 5, text: 'Instant family classic.', date: '2026-11-20T21:00:00.000Z' },
      ],
    },
  },
};

// With Firebase, everything comes from Firestore (see lib/sync.ts); the demo seed is only for local mode.
const empty: Data = {
  users: [],
  groups: [],
  currentUserId: '',
  currentGroupId: null,
  votes: {},
  deckQueue: {},
  watched: {},
  reviews: {},
  wishlists: {},
  communityReviews: [],
  following: {},
};

export const useStore = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...(firebaseEnabled ? empty : seed),

      switchUser: (userId) =>
        set((s) => {
          // With Firebase you are whoever is signed in.
          if (firebaseEnabled) return {};
          const inCurrent = s.groups.find((g) => g.id === s.currentGroupId)?.memberIds.includes(userId);
          return {
            currentUserId: userId,
            currentGroupId: inCurrent ? s.currentGroupId : (s.groups.find((g) => g.memberIds.includes(userId))?.id ?? null),
          };
        }),

      renameUser: (name) => {
        set((s) => ({ users: s.users.map((u) => (u.id === s.currentUserId ? { ...u, name } : u)) }));
        remote.updateProfile(get().currentUserId, { name });
      },

      setAvatar: (dataUrl) => {
        set((s) => ({ users: s.users.map((u) => (u.id === s.currentUserId ? { ...u, avatar: dataUrl ?? undefined } : u)) }));
        remote.updateProfile(get().currentUserId, { avatar: dataUrl });
      },

      setBio: (bio) => {
        set((s) => ({ users: s.users.map((u) => (u.id === s.currentUserId ? { ...u, bio: bio.trim() || undefined } : u)) }));
        remote.updateProfile(get().currentUserId, { bio: bio.trim() || null });
      },

      toggleFollow: (userId) => {
        const s = get();
        if (userId === s.currentUserId) return false;
        const mine = s.following[s.currentUserId] ?? [];
        const now = !mine.includes(userId);
        const next = now ? [...mine, userId] : mine.filter((id) => id !== userId);
        set({ following: { ...s.following, [s.currentUserId]: next } });
        remote.setFollowing(s.currentUserId, next);
        return now;
      },

      addFavourite: (movieId) => {
        const s = get();
        const me = s.users.find((u) => u.id === s.currentUserId);
        const favs = me?.favourites ?? [];
        if (!me || favs.includes(movieId) || favs.length >= MAX_FAVOURITES) return false;
        const next = [...favs, movieId];
        set({ users: s.users.map((u) => (u.id === me.id ? { ...u, favourites: next } : u)) });
        remote.updateProfile(me.id, { favourites: next });
        return true;
      },

      removeFavourite: (movieId) => {
        const s = get();
        const next = (s.users.find((u) => u.id === s.currentUserId)?.favourites ?? []).filter((id) => id !== movieId);
        set({ users: s.users.map((u) => (u.id === s.currentUserId ? { ...u, favourites: next } : u)) });
        remote.updateProfile(s.currentUserId, { favourites: next });
      },

      switchGroup: (groupId) => set({ currentGroupId: groupId }),

      createGroup: (name) => {
        const s = get();
        const id = firebaseEnabled ? remote.newGroupId() : `g${Date.now().toString(36)}`;
        const group: Group = { id, name, code: makeCode(s.groups), memberIds: [s.currentUserId], adminId: s.currentUserId };
        set({ groups: [...s.groups, group], currentGroupId: group.id });
        remote.createGroup(group);
        return group;
      },

      joinGroup: async (code) => {
        const s = get();
        const clean = code.trim().toUpperCase();
        const group = s.groups.find((g) => g.code === clean);
        if (firebaseEnabled && !group?.memberIds.includes(s.currentUserId)) {
          // Groups you're not in aren't readable, so look the code up on the server.
          const groupId = await remote.joinGroupByCode(clean, s.currentUserId);
          if (!groupId) return 'not-found';
          set({ currentGroupId: groupId });
          return 'joined';
        }
        if (!group) return 'not-found';
        if (group.memberIds.includes(s.currentUserId)) {
          set({ currentGroupId: group.id });
          return 'already-member';
        }
        set({
          groups: s.groups.map((g) => (g.id === group.id ? { ...g, memberIds: [...g.memberIds, s.currentUserId] } : g)),
          currentGroupId: group.id,
        });
        return 'joined';
      },

      deleteGroup: async (groupId) => {
        const group = get().groups.find((g) => g.id === groupId);
        if (!group || group.adminId !== get().currentUserId) return false;
        // Server first, so a failed delete doesn't make the group vanish only on this device.
        if (firebaseEnabled) await remote.deleteGroup(group);
        set((s) => {
          const drop = <T>(rec: Record<string, T>) => Object.fromEntries(Object.entries(rec).filter(([k]) => k !== groupId));
          const groups = s.groups.filter((g) => g.id !== groupId);
          const next = s.currentGroupId === groupId ? (groups.find((g) => g.memberIds.includes(s.currentUserId))?.id ?? null) : s.currentGroupId;
          return {
            groups,
            currentGroupId: next,
            votes: drop(s.votes),
            watched: drop(s.watched),
            reviews: drop(s.reviews),
            deckQueue: Object.fromEntries(Object.entries(s.deckQueue).filter(([k]) => !k.startsWith(`${groupId}:`))),
          };
        });
        return true;
      },

      updateGroup: (groupId, details) => {
        const s = get();
        const group = s.groups.find((g) => g.id === groupId);
        if (!group || group.adminId !== s.currentUserId) return false;
        const next: Group = { ...group };
        if (details.name !== undefined) next.name = details.name.trim() || group.name;
        if (details.description !== undefined) next.description = details.description.trim() || undefined;
        if (details.photo !== undefined) next.photo = details.photo ?? undefined;
        set({ groups: s.groups.map((g) => (g.id === groupId ? next : g)) });
        remote.updateGroup(groupId, {
          name: details.name !== undefined ? next.name : undefined,
          description: details.description !== undefined ? (next.description ?? null) : undefined,
          photo: details.photo,
        });
        return true;
      },

      vote: (movieId, v) => {
        const s = get();
        const gid = deckId(s);
        const uid = s.currentUserId;
        const groupVotes: GroupVotes = { ...s.votes[gid], [uid]: { ...s.votes[gid]?.[uid], [movieId]: v } };
        const key = deckKey(gid, uid);
        const group = s.groups.find((g) => g.id === gid);
        const matched = v === 'like' && !!group && isMatch(group, groupVotes, movieId);
        const queue = s.deckQueue[key] ?? [];
        set({
          votes: { ...s.votes, [gid]: groupVotes },
          deckQueue: { ...s.deckQueue, [key]: queue.filter((id) => id !== movieId) },
        });
        remote.castVote(gid, uid, movieId, v);
        if (queue.includes(movieId)) remote.setDeck(gid, uid, queue.filter((id) => id !== movieId));
        return matched;
      },

      saveCommunityReview: (movieId, stars, text, spoilers, withUserIds) => {
        const s = get();
        const existing = s.communityReviews.find((r) => r.movieId === movieId && r.userId === s.currentUserId);
        const review: CommunityReview = {
          id: existing?.id ?? `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          movieId,
          userId: s.currentUserId,
          stars,
          text: text.trim(),
          spoilers,
          withUserIds: [...new Set(withUserIds)].filter((id) => id !== s.currentUserId),
          createdAt: new Date().toISOString(),
          likes: existing?.likes ?? [],
        };
        set({ communityReviews: [review, ...s.communityReviews.filter((r) => r.id !== review.id)] });
        remote.saveCommunityReview(review);
      },

      deleteCommunityReview: (reviewId) => {
        const s = get();
        if (!s.communityReviews.some((r) => r.id === reviewId && r.userId === s.currentUserId)) return;
        set({ communityReviews: s.communityReviews.filter((r) => r.id !== reviewId) });
        remote.deleteCommunityReview(reviewId);
      },

      toggleReviewLike: (reviewId) => {
        const s = get();
        const review = s.communityReviews.find((r) => r.id === reviewId);
        if (!review || review.userId === s.currentUserId) return;
        const liked = !review.likes.includes(s.currentUserId);
        const likes = liked ? [...review.likes, s.currentUserId] : review.likes.filter((id) => id !== s.currentUserId);
        set({ communityReviews: s.communityReviews.map((r) => (r.id === reviewId ? { ...r, likes } : r)) });
        remote.setReviewLike(reviewId, s.currentUserId, liked);
      },

      addToDeck: (movieId) => {
        const s = get();
        const gid = deckId(s);
        const key = deckKey(gid, s.currentUserId);
        const queue = s.deckQueue[key] ?? [];
        if (queue.includes(movieId)) return;
        set({ deckQueue: { ...s.deckQueue, [key]: [movieId, ...queue] } });
        remote.setDeck(gid, s.currentUserId, [movieId, ...queue]);
      },

      markWatched: (movieId) => {
        const s = get();
        const gid = s.currentGroupId;
        if (!gid || s.watched[gid]?.includes(movieId)) return;
        set({ watched: { ...s.watched, [gid]: [...(s.watched[gid] ?? []), movieId] } });
        remote.markWatched(gid, movieId);
      },

      toggleWishlist: (movieId) => {
        const s = get();
        const list = s.wishlists[s.currentUserId] ?? [];
        const adding = !list.includes(movieId);
        const next = adding ? [movieId, ...list] : list.filter((id) => id !== movieId);
        set({ wishlists: { ...s.wishlists, [s.currentUserId]: next } });
        remote.setWishlist(s.currentUserId, next);
        return adding;
      },

      saveReview: (movieId, stars, text) => {
        const s = get();
        const gid = s.currentGroupId;
        if (!gid) return;
        const list = s.reviews[gid]?.[movieId] ?? [];
        const review: Review = { userId: s.currentUserId, stars, text: text.trim(), date: new Date().toISOString() };
        set({
          reviews: {
            ...s.reviews,
            [gid]: { ...s.reviews[gid], [movieId]: [...list.filter((r) => r.userId !== s.currentUserId), review] },
          },
        });
        remote.saveGroupReview(gid, movieId, review);
      },
    }),
    {
      // Firebase mode keeps its data in Firestore's own offline cache; only remember the open group here.
      name: firebaseEnabled ? 'kelab-firebase-session' : 'flickpick-store',
      version: 3,
      partialize: (s) => (firebaseEnabled ? { currentGroupId: s.currentGroupId } : s) as Data & Actions,
      // v1 groups had no admin. Demo groups take theirs from the seed; others get the first member (the creator).
      migrate: (persisted, version) => {
        const state = persisted as Data;
        if (version < 2 && Array.isArray(state?.groups)) {
          state.groups = state.groups.map((g) => {
            const demo = seed.groups.find((d) => d.id === g.id);
            return {
              ...g,
              adminId: g.adminId ?? (demo && g.memberIds.includes(demo.adminId) ? demo.adminId : g.memberIds[0]),
              description: g.description ?? demo?.description,
            };
          });
        }
        // v3 removed chat: drop saved messages and read markers.
        if (version < 3 && state) {
          const old = state as Data & { messages?: unknown; lastRead?: unknown };
          delete old.messages;
          delete old.lastRead;
        }
        return state as Data & Actions;
      },
    },
  ),
);
