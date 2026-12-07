import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { fbDb, firebaseEnabled } from './firebase';
import { imageFileToAvatar } from './image';
import type { CommunityReview, Group, Review, User, Vote } from '../types';

/**
 * Firestore writes. The store updates its own state first (so the UI reacts instantly),
 * then calls these; the live listeners in sync.ts bring back the server's version.
 *
 * Layout:
 *   users/{uid}                          name, avatar, bio, favourites[], following[], wishlist[]
 *   groups/{gid}                         name, code, memberIds[], adminId, description, photo, watched[]
 *   groups/{gid}/votes/{uid}             votes: { movieId: 'like' | 'skip' }
 *   groups/{gid}/decks/{uid}             queue: movieId[]   (private to that member)
 *   groups/{gid}/reviews/{movieId__uid}  movieId, userId, stars, text, date
 *   soloSwipes/{uid}                     votes: { movieId: vote }, queue: movieId[]   (swiping outside a group, private)
 *   groupCodes/{code}                    groupId            (lets people join without seeing every group)
 *   communityReviews/{id}                movieId, userId, stars, text, spoilers, withUserIds[], createdAt, likes[]
 */

const db = () => fbDb();

/** Runs a write in the background and logs failures (the listeners correct local state). */
function fire(label: string, p: () => Promise<unknown>) {
  if (!firebaseEnabled) return;
  p().catch((err) => console.error(`[firebase] ${label} failed`, err));
}

export const groupReviewId = (movieId: string, userId: string) => `${movieId}__${userId}`;

// ---------- users ----------

export type UserDoc = Omit<User, 'id'> & { following?: string[]; wishlist?: string[] };

/**
 * Creates the profile the first time someone signs in. Never overwrites an existing one, except to
 * replace a Google photo address with a saved copy of the photo (see savedGooglePhoto).
 */
export async function ensureUserDoc(uid: string, name: string, photoURL: string | null) {
  const ref = doc(db(), 'users', uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    // Photos the person uploaded are already saved copies; only Google addresses are swapped.
    const current = snap.data().avatar as string | undefined;
    if (current && isGooglePhoto(current) && photoURL) {
      const saved = await savedGooglePhoto(photoURL);
      if (saved) await updateDoc(ref, { avatar: saved });
    }
    return;
  }
  const data: UserDoc & { createdAt: string } = {
    name: name.trim().slice(0, 30) || 'Movie fan',
    favourites: [],
    following: [],
    wishlist: [],
    createdAt: new Date().toISOString(),
  };
  if (photoURL) data.avatar = (await savedGooglePhoto(photoURL)) ?? photoURL;
  await setDoc(ref, data);
}

const isGooglePhoto = (src: string) => /^https:\/\/[^/]*googleusercontent\.com\//.test(src);

/**
 * A saved 256px copy of the Google profile photo, or null if Google won't let the page read it.
 * Older Google photo addresses (/a-/...) never can be read by a page, and the share card can only
 * draw photos it can read, so the photo is kept as a copy instead of an address.
 */
async function savedGooglePhoto(photoURL: string): Promise<string | null> {
  if (!isGooglePhoto(photoURL)) return null;
  const big = photoURL.replace(/=s\d+(-c)?$/, '=s256-c');
  for (const url of big === photoURL ? [photoURL] : [big, photoURL]) {
    try {
      const res = await fetch(url, { mode: 'cors', referrerPolicy: 'no-referrer' });
      if (!res.ok) continue;
      const blob = await res.blob();
      return await imageFileToAvatar(new File([blob], 'google-photo', { type: blob.type || 'image/jpeg' }));
    } catch {
      // Not readable: try the next address, or keep the address.
    }
  }
  return null;
}

export function updateProfile(uid: string, fields: { name?: string; avatar?: string | null; bio?: string | null; favourites?: string[] }) {
  const data: Record<string, unknown> = {};
  if (fields.name !== undefined) data.name = fields.name;
  if (fields.avatar !== undefined) data.avatar = fields.avatar ?? deleteField();
  if (fields.bio !== undefined) data.bio = fields.bio ?? deleteField();
  if (fields.favourites !== undefined) data.favourites = fields.favourites;
  fire('updateProfile', () => updateDoc(doc(db(), 'users', uid), data));
}

export const setFollowing = (uid: string, following: string[]) =>
  fire('setFollowing', () => updateDoc(doc(db(), 'users', uid), { following }));

export const setWishlist = (uid: string, wishlist: string[]) =>
  fire('setWishlist', () => updateDoc(doc(db(), 'users', uid), { wishlist }));

// ---------- groups ----------

export const newGroupId = () => doc(collection(db(), 'groups')).id;

export function createGroup(group: Group) {
  fire('createGroup', () => {
    const batch = writeBatch(db());
    const { id, ...data } = group;
    batch.set(doc(db(), 'groups', id), { ...data, watched: [] });
    batch.set(doc(db(), 'groupCodes', group.code), { groupId: id });
    return batch.commit();
  });
}

/** Looks a code up and adds the user to that group. Returns the group id, or null if no group has that code. */
export async function joinGroupByCode(code: string, uid: string): Promise<string | null> {
  const snap = await getDoc(doc(db(), 'groupCodes', code));
  if (!snap.exists()) return null;
  const groupId = snap.data().groupId as string;
  await updateDoc(doc(db(), 'groups', groupId), { memberIds: arrayUnion(uid) });
  return groupId;
}

export function updateGroup(groupId: string, fields: { name?: string; description?: string | null; photo?: string | null }) {
  const data: Record<string, unknown> = {};
  if (fields.name !== undefined) data.name = fields.name;
  if (fields.description !== undefined) data.description = fields.description ?? deleteField();
  if (fields.photo !== undefined) data.photo = fields.photo ?? deleteField();
  fire('updateGroup', () => updateDoc(doc(db(), 'groups', groupId), data));
}

/**
 * Deletes a group and everything in it (votes, swipe decks, reviews, invite code). Admin only.
 * Sub-collections go first: their rules check membership through the group document.
 */
export async function deleteGroup(group: Group) {
  const d = db();
  const [votes, reviews] = await Promise.all([
    getDocs(collection(d, 'groups', group.id, 'votes')),
    getDocs(collection(d, 'groups', group.id, 'reviews')),
  ]);
  const refs = [
    ...votes.docs.map((x) => x.ref),
    ...reviews.docs.map((x) => x.ref),
    // Decks are private, so delete each member's by id (deleting a missing doc is fine).
    ...group.memberIds.map((uid) => doc(d, 'groups', group.id, 'decks', uid)),
  ];
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(d);
    refs.slice(i, i + 450).forEach((r) => batch.delete(r));
    await batch.commit();
  }
  const last = writeBatch(d);
  last.delete(doc(d, 'groupCodes', group.code));
  last.delete(doc(d, 'groups', group.id));
  await last.commit();
}

export const markWatched = (groupId: string, movieId: string) =>
  fire('markWatched', () => updateDoc(doc(db(), 'groups', groupId), { watched: arrayUnion(movieId) }));

// ---------- swiping ----------

/** Deck id used in place of a group id when someone swipes without being in a group. */
export const SOLO_DECK = 'solo';

const soloRef = (uid: string) => doc(db(), 'soloSwipes', uid);

export const castVote = (groupId: string, uid: string, movieId: string, vote: Vote) =>
  fire('vote', () =>
    setDoc(groupId === SOLO_DECK ? soloRef(uid) : doc(db(), 'groups', groupId, 'votes', uid), { votes: { [movieId]: vote } }, { merge: true }),
  );

export const setDeck = (groupId: string, uid: string, queue: string[]) =>
  fire('setDeck', () =>
    groupId === SOLO_DECK ? setDoc(soloRef(uid), { queue }, { merge: true }) : setDoc(doc(db(), 'groups', groupId, 'decks', uid), { queue }),
  );

// ---------- reviews ----------

export const saveGroupReview = (groupId: string, movieId: string, review: Review) =>
  fire('saveGroupReview', () =>
    setDoc(doc(db(), 'groups', groupId, 'reviews', groupReviewId(movieId, review.userId)), { movieId, ...review }),
  );

export function saveCommunityReview(review: CommunityReview) {
  // Likes belong to other people: merge so an edit never overwrites likes that arrived meanwhile.
  const { id, likes: _likes, ...data } = review;
  fire('saveCommunityReview', () => setDoc(doc(db(), 'communityReviews', id), data, { merge: true }));
}

export const deleteCommunityReview = (id: string) => fire('deleteCommunityReview', () => deleteDoc(doc(db(), 'communityReviews', id)));

export const setReviewLike = (id: string, uid: string, liked: boolean) =>
  fire('setReviewLike', () => updateDoc(doc(db(), 'communityReviews', id), { likes: liked ? arrayUnion(uid) : arrayRemove(uid) }));
