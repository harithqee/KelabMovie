import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
} from 'firebase/auth';
import { collection, doc, limit, onSnapshot, orderBy, query, where, type Unsubscribe } from 'firebase/firestore';
import { create } from 'zustand';
import { fbAuth, fbDb, firebaseEnabled, googleProvider } from './firebase';
import { ensureUserDoc, SOLO_DECK, type UserDoc } from './remote';
import { deckKey, useStore } from '../store/useStore';
import type { CommunityReview, Group, GroupVotes, Review, User } from '../types';

/**
 * Keeps the Zustand store in step with Firestore while someone is signed in.
 * Components keep reading useStore as before; this file is the only place that
 * turns Firestore snapshots into store state.
 */

export type SessionStatus = 'local' | 'loading' | 'signed-out' | 'ready';

interface SessionState {
  status: SessionStatus;
  error: string | null;
  /** Popup by default; falls back to a full-page redirect where popups are blocked. */
  signIn: (method?: 'popup' | 'redirect') => Promise<boolean>;
  signOut: () => Promise<void>;
}

export const useSession = create<SessionState>()((set) => ({
  status: firebaseEnabled ? 'loading' : 'local',
  error: null,
  signIn: async (method = 'popup'): Promise<boolean> => {
    if (!firebaseEnabled) return true;
    set({ error: null });
    try {
      if (method === 'redirect') {
        await signInWithRedirect(fbAuth(), googleProvider);
        return false; // the page navigates away
      }
      await signInWithPopup(fbAuth(), googleProvider);
      return true;
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      // In-app browsers and some phones block popups: sign in on a full page instead.
      if (method === 'popup' && (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')) {
        return useSession.getState().signIn('redirect');
      }
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        set({ error: 'Google sign-in failed. Try again.' });
        console.error('[firebase] sign-in failed', err);
      }
      return false;
    }
  },
  signOut: async () => {
    if (firebaseEnabled) await fbSignOut(fbAuth());
  },
}));

/** Listeners for the signed-in user. */
let top: Unsubscribe[] = [];
/** groupId -> listeners for that group's votes, deck and reviews. */
const perGroup = new Map<string, Unsubscribe[]>();

function stopAll() {
  top.forEach((u) => u());
  top = [];
  perGroup.forEach((subs) => subs.forEach((u) => u()));
  perGroup.clear();
}

const logError = (what: string) => (err: Error) => console.error(`[firebase] listening to ${what} failed`, err);

function watchGroup(groupId: string, uid: string) {
  const db = fbDb();
  const set = useStore.setState;
  const subs = [
    onSnapshot(
      collection(db, 'groups', groupId, 'votes'),
      (snap) => {
        const votes: GroupVotes = {};
        snap.forEach((d) => (votes[d.id] = (d.data().votes ?? {}) as GroupVotes[string]));
        set((s) => ({ votes: { ...s.votes, [groupId]: votes } }));
      },
      logError(`votes of ${groupId}`),
    ),
    onSnapshot(
      collection(db, 'groups', groupId, 'reviews'),
      (snap) => {
        const byMovie: Record<string, Review[]> = {};
        snap.forEach((d) => {
          const { movieId, userId, stars, text, date } = d.data();
          (byMovie[movieId] ??= []).push({ userId, stars, text, date });
        });
        for (const list of Object.values(byMovie)) list.sort((a, b) => a.date.localeCompare(b.date));
        set((s) => ({ reviews: { ...s.reviews, [groupId]: byMovie } }));
      },
      logError(`reviews of ${groupId}`),
    ),
    onSnapshot(
      // Each member's "Add to swipe deck" queue is private, so only read our own.
      doc(db, 'groups', groupId, 'decks', uid),
      (snap) => {
        const queue = (snap.data()?.queue ?? []) as string[];
        set((s) => ({ deckQueue: { ...s.deckQueue, [deckKey(groupId, uid)]: queue } }));
      },
      logError(`deck in ${groupId}`),
    ),
  ];
  perGroup.set(groupId, subs);
}

function unwatchGroup(groupId: string) {
  perGroup.get(groupId)?.forEach((u) => u());
  perGroup.delete(groupId);
  useStore.setState((s) => {
    const drop = <T>(rec: Record<string, T>) => Object.fromEntries(Object.entries(rec).filter(([k]) => k !== groupId));
    return { votes: drop(s.votes), reviews: drop(s.reviews), watched: drop(s.watched) };
  });
}

function startSync(uid: string) {
  const db = fbDb();
  const set = useStore.setState;

  top.push(
    // Everyone's public profile: names and photos, favourites, wishlists and who they follow.
    onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const users: User[] = [];
        const wishlists: Record<string, string[]> = {};
        const following: Record<string, string[]> = {};
        snap.forEach((d) => {
          const data = d.data() as UserDoc;
          users.push({ id: d.id, name: data.name, avatar: data.avatar, bio: data.bio, favourites: data.favourites ?? [] });
          wishlists[d.id] = data.wishlist ?? [];
          following[d.id] = data.following ?? [];
        });
        set({ users, wishlists, following });
        if (users.some((u) => u.id === uid)) useSession.setState({ status: 'ready' });
      },
      logError('users'),
    ),

    // Groups I'm in.
    onSnapshot(
      query(collection(db, 'groups'), where('memberIds', 'array-contains', uid)),
      (snap) => {
        const groups: Group[] = [];
        const watched: Record<string, string[]> = {};
        snap.forEach((d) => {
          const { watched: w, ...data } = d.data();
          groups.push({ id: d.id, ...(data as Omit<Group, 'id'>) });
          watched[d.id] = (w ?? []) as string[];
        });
        groups.sort((a, b) => a.name.localeCompare(b.name));

        const ids = new Set(groups.map((g) => g.id));
        for (const id of [...perGroup.keys()]) if (!ids.has(id)) unwatchGroup(id);
        for (const id of ids) if (!perGroup.has(id)) watchGroup(id, uid);

        set((s) => ({
          groups,
          watched,
          currentGroupId: s.currentGroupId && ids.has(s.currentGroupId) ? s.currentGroupId : (groups[0]?.id ?? null),
        }));
      },
      logError('groups'),
    ),

    // My swipes outside any group, and the "Add to swipe deck" queue that goes with them.
    onSnapshot(
      doc(db, 'soloSwipes', uid),
      (snap) => {
        const data = snap.data();
        set((s) => ({
          votes: { ...s.votes, [SOLO_DECK]: { [uid]: (data?.votes ?? {}) as GroupVotes[string] } },
          deckQueue: { ...s.deckQueue, [deckKey(SOLO_DECK, uid)]: (data?.queue ?? []) as string[] },
        }));
      },
      logError('solo swipes'),
    ),

    // Public reviews feed, newest first.
    onSnapshot(
      query(collection(db, 'communityReviews'), orderBy('createdAt', 'desc'), limit(500)),
      (snap) => {
        const communityReviews = snap.docs.map((d): CommunityReview => {
          const data = d.data() as Omit<CommunityReview, 'id'>;
          return { ...data, id: d.id, likes: data.likes ?? [] };
        });
        set({ communityReviews });
      },
      logError('community reviews'),
    ),
  );
}

let started = false;

/** Call once on app start. Signs the store in and out as Firebase Auth changes. */
export function initFirebaseSession() {
  if (!firebaseEnabled || started) return;
  started = true;
  if (import.meta.env.VITE_FIREBASE_EMULATORS === 'true') {
    // Emulator-only test hook: sign in as a fake Google user without the popup (the Auth emulator accepts unsigned tokens).
    (window as unknown as Record<string, unknown>).__kelabTestSignIn = (sub: string, name: string) =>
      signInWithCredential(fbAuth(), GoogleAuthProvider.credential(JSON.stringify({ sub, name, email: `${sub}@example.test`, email_verified: true })));
  }
  // Surfaces errors from a redirect sign-in (success is picked up by onAuthStateChanged).
  getRedirectResult(fbAuth()).catch((err) => {
    console.error('[firebase] redirect sign-in failed', err);
    useSession.setState({ error: 'Google sign-in failed. Try again.' });
  });
  onAuthStateChanged(fbAuth(), async (fbUser) => {
    stopAll();
    if (!fbUser) {
      // Status first, so the app shell redirects to /login before the data disappears.
      useSession.setState({ status: 'signed-out' });
      useStore.setState({
        users: [],
        groups: [],
        currentUserId: '',
        votes: {},
        deckQueue: {},
        watched: {},
        reviews: {},
        wishlists: {},
        communityReviews: [],
        following: {},
      });
      return;
    }
    useSession.setState({ status: 'loading' });
    useStore.setState({ currentUserId: fbUser.uid });
    try {
      await ensureUserDoc(fbUser.uid, fbUser.displayName ?? '', fbUser.photoURL);
    } catch (err) {
      console.error('[firebase] could not create profile', err);
    }
    startSync(fbUser.uid);
  });
}
