// Checks firestore.rules against the local emulators with two signed-in users and one signed-out client.
// Run `npm run emulators` first, then `npm run test:rules`.
import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, connectAuthEmulator, getAuth, signInWithCredential } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

const PROJECT = 'demo-kelab';
const run = Date.now().toString(36);
let failures = 0;

async function client(name, sub) {
  const app = initializeApp({ apiKey: 'demo-key', projectId: PROJECT, appId: 'demo-app', authDomain: 'demo-kelab.firebaseapp.com' }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  let uid = null;
  if (sub) {
    const cred = GoogleAuthProvider.credential(JSON.stringify({ sub: `${sub}-${run}`, name: sub, email: `${sub}-${run}@example.test`, email_verified: true }));
    uid = (await signInWithCredential(auth, cred)).user.uid;
  }
  return { db, uid };
}

async function expectOk(label, fn) {
  try {
    await fn();
    console.log(`  ok    ${label}`);
  } catch (e) {
    failures++;
    console.log(`  FAIL  ${label}: expected success, got ${e.code ?? e.message}`);
  }
}

async function expectDenied(label, fn) {
  try {
    await fn();
    failures++;
    console.log(`  FAIL  ${label}: expected permission-denied, but it succeeded`);
  } catch (e) {
    if (e.code === 'permission-denied') console.log(`  ok    ${label} (denied)`);
    else {
      failures++;
      console.log(`  FAIL  ${label}: expected permission-denied, got ${e.code ?? e.message}`);
    }
  }
}

const alex = await client('alex', 'alex');
const sam = await client('sam', 'sam');
const anon = await client('anon', null);
const A = alex.uid;
const S = sam.uid;
const newUser = (name) => ({ name, favourites: [], following: [], wishlist: [], createdAt: new Date().toISOString() });

console.log('\nProfiles');
await expectOk('Alex creates own profile', () => setDoc(doc(alex.db, 'users', A), newUser('Alex')));
await expectOk('Sam creates own profile', () => setDoc(doc(sam.db, 'users', S), newUser('Sam')));
await expectDenied("Sam creates a profile under Alex's id", () => setDoc(doc(sam.db, 'users', `${A}x`), newUser('Fake')));
await expectOk('Sam reads Alex profile', () => getDoc(doc(sam.db, 'users', A)));
await expectDenied('Signed-out client reads profiles', () => getDocs(collection(anon.db, 'users')));
await expectOk('Alex sets bio, avatar, wishlist, following', () =>
  updateDoc(doc(alex.db, 'users', A), { bio: 'Hi', avatar: 'data:image/jpeg;base64,AAAA', wishlist: ['m1'], following: [S] }),
);
await expectOk('Alex removes bio', () => updateDoc(doc(alex.db, 'users', A), { bio: deleteField() }));
await expectDenied("Sam edits Alex's profile", () => updateDoc(doc(sam.db, 'users', A), { bio: 'hacked' }));
await expectDenied('Alex saves 5 favourites', () => updateDoc(doc(alex.db, 'users', A), { favourites: ['1', '2', '3', '4', '5'] }));
await expectDenied('Alex adds an unknown field', () => updateDoc(doc(alex.db, 'users', A), { isAdmin: true }));

console.log('\nGroups');
const gid = doc(collection(alex.db, 'groups')).id;
const code = run.slice(-6).toUpperCase().padStart(6, 'X').replace(/[^A-Z0-9]/g, 'Q');
await expectOk('Alex creates a group and claims its code in one batch', () => {
  const b = writeBatch(alex.db);
  b.set(doc(alex.db, 'groups', gid), { name: 'Crew', code, memberIds: [A], adminId: A, watched: [] });
  b.set(doc(alex.db, 'groupCodes', code), { groupId: gid });
  return b.commit();
});
await expectDenied('Sam claims the same code for his own group', () => {
  const g2 = doc(collection(sam.db, 'groups')).id;
  const b = writeBatch(sam.db);
  b.set(doc(sam.db, 'groups', g2), { name: 'Copy', code, memberIds: [S], adminId: S, watched: [] });
  b.set(doc(sam.db, 'groupCodes', code), { groupId: g2 });
  return b.commit();
});
await expectDenied('Sam creates a group that lists Alex as a member', () => {
  const g3 = doc(collection(sam.db, 'groups')).id;
  const c3 = 'ZZ' + code.slice(2);
  const b = writeBatch(sam.db);
  b.set(doc(sam.db, 'groups', g3), { name: 'Trap', code: c3, memberIds: [S, A], adminId: S, watched: [] });
  b.set(doc(sam.db, 'groupCodes', c3), { groupId: g3 });
  return b.commit();
});
await expectDenied('Sam reads the group before joining', () => getDoc(doc(sam.db, 'groups', gid)));
await expectDenied('Sam lists all invite codes', () => getDocs(collection(sam.db, 'groupCodes')));
await expectOk('Sam looks up the code', async () => {
  const snap = await getDoc(doc(sam.db, 'groupCodes', code));
  if (snap.data()?.groupId !== gid) throw new Error('wrong group id');
});
await expectDenied('Sam adds someone else while joining', () => updateDoc(doc(sam.db, 'groups', gid), { memberIds: arrayUnion(S, 'someone-else') }));
await expectOk('Sam joins with the code', () => updateDoc(doc(sam.db, 'groups', gid), { memberIds: arrayUnion(S) }));
await expectOk('Sam reads the group after joining', () => getDoc(doc(sam.db, 'groups', gid)));
await expectDenied('Sam removes Alex from the group', () => updateDoc(doc(sam.db, 'groups', gid), { memberIds: arrayRemove(A) }));
await expectDenied('Sam (not admin) renames the group', () => updateDoc(doc(sam.db, 'groups', gid), { name: 'Sam rules' }));
await expectDenied('Sam makes himself admin', () => updateDoc(doc(sam.db, 'groups', gid), { adminId: S }));
await expectOk('Alex (admin) edits name, description and photo', () =>
  updateDoc(doc(alex.db, 'groups', gid), { name: 'Crew 2', description: 'Fridays', photo: 'data:image/jpeg;base64,AAAA' }),
);
await expectOk('Alex removes the photo', () => updateDoc(doc(alex.db, 'groups', gid), { photo: deleteField() }));
await expectOk('Sam marks a movie watched', () => updateDoc(doc(sam.db, 'groups', gid), { watched: arrayUnion('m1') }));
await expectDenied('Sam un-marks a watched movie', () => updateDoc(doc(sam.db, 'groups', gid), { watched: arrayRemove('m1') }));

console.log('\nSwiping');
await expectOk('Alex votes', () => setDoc(doc(alex.db, 'groups', gid, 'votes', A), { votes: { m1: 'like' } }, { merge: true }));
await expectOk('Sam votes', () => setDoc(doc(sam.db, 'groups', gid, 'votes', S), { votes: { m1: 'like', m2: 'skip' } }, { merge: true }));
await expectOk("Sam reads everyone's votes", () => getDocs(collection(sam.db, 'groups', gid, 'votes')));
await expectDenied('Sam votes as Alex', () => setDoc(doc(sam.db, 'groups', gid, 'votes', A), { votes: { m9: 'skip' } }, { merge: true }));
await expectDenied('Signed-out client reads votes', () => getDocs(collection(anon.db, 'groups', gid, 'votes')));
await expectOk('Alex saves his swipe deck', () => setDoc(doc(alex.db, 'groups', gid, 'decks', A), { queue: ['m5'] }));
await expectDenied("Sam reads Alex's swipe deck", () => getDoc(doc(sam.db, 'groups', gid, 'decks', A)));

console.log('\nGroup reviews');
await expectOk('Sam reviews a movie', () =>
  setDoc(doc(sam.db, 'groups', gid, 'reviews', `m1__${S}`), { movieId: 'm1', userId: S, stars: 4, text: 'Fun', date: new Date().toISOString() }),
);
await expectDenied('Sam writes a review as Alex', () =>
  setDoc(doc(sam.db, 'groups', gid, 'reviews', `m1__${A}`), { movieId: 'm1', userId: A, stars: 1, text: 'Bad', date: new Date().toISOString() }),
);
await expectDenied('Sam gives 6 stars', () =>
  setDoc(doc(sam.db, 'groups', gid, 'reviews', `m2__${S}`), { movieId: 'm2', userId: S, stars: 6, text: '', date: new Date().toISOString() }),
);

console.log('\nPublic reviews');
const rid = `rev-${run}`;
const review = { movieId: 'm1', userId: A, stars: 5, text: 'Great', spoilers: false, withUserIds: [S], createdAt: new Date().toISOString() };
await expectOk('Alex posts a review', () => setDoc(doc(alex.db, 'communityReviews', rid), review, { merge: true }));
await expectDenied('Sam posts a review as Alex', () => setDoc(doc(sam.db, 'communityReviews', `${rid}-fake`), review));
await expectOk('Sam likes it', () => updateDoc(doc(sam.db, 'communityReviews', rid), { likes: arrayUnion(S) }));
await expectDenied('Sam adds a like for someone else', () => updateDoc(doc(sam.db, 'communityReviews', rid), { likes: arrayUnion('ghost') }));
await expectDenied("Sam edits Alex's text", () => updateDoc(doc(sam.db, 'communityReviews', rid), { text: 'Bad' }));
await expectOk('Alex edits his review (likes kept by merge)', () =>
  setDoc(doc(alex.db, 'communityReviews', rid), { ...review, text: 'Still great' }, { merge: true }),
);
await expectOk("Sam's like survived the edit", async () => {
  const likes = (await getDoc(doc(alex.db, 'communityReviews', rid))).data()?.likes ?? [];
  if (!likes.includes(S)) throw new Error('like lost');
});
await expectDenied('Alex likes his own review', () => updateDoc(doc(alex.db, 'communityReviews', rid), { likes: arrayUnion(A) }));
await expectOk('Sam unlikes it', () => updateDoc(doc(sam.db, 'communityReviews', rid), { likes: arrayRemove(S) }));
await expectDenied("Sam deletes Alex's review", () => deleteDoc(doc(sam.db, 'communityReviews', rid)));
await expectDenied('Signed-out client reads reviews', () => getDocs(collection(anon.db, 'communityReviews')));
await expectOk('Alex deletes his review', () => deleteDoc(doc(alex.db, 'communityReviews', rid)));

console.log('\nDeleting a group');
await expectDenied('Sam (member, not admin) deletes the group', () => deleteDoc(doc(sam.db, 'groups', gid)));
await expectDenied("Sam deletes Alex's votes", () => deleteDoc(doc(sam.db, 'groups', gid, 'votes', A)));
await expectDenied('Sam deletes the invite code', () => deleteDoc(doc(sam.db, 'groupCodes', code)));
await expectOk('Alex (admin) clears votes, reviews and decks', async () => {
  const b = writeBatch(alex.db);
  for (const d of (await getDocs(collection(alex.db, 'groups', gid, 'votes'))).docs) b.delete(d.ref);
  for (const d of (await getDocs(collection(alex.db, 'groups', gid, 'reviews'))).docs) b.delete(d.ref);
  for (const uid of [A, S]) b.delete(doc(alex.db, 'groups', gid, 'decks', uid));
  await b.commit();
});
await expectOk('Alex deletes the group and its code together', () => {
  const b = writeBatch(alex.db);
  b.delete(doc(alex.db, 'groupCodes', code));
  b.delete(doc(alex.db, 'groups', gid));
  return b.commit();
});
await expectOk('The code no longer finds a group', async () => {
  if ((await getDoc(doc(sam.db, 'groupCodes', code))).exists()) throw new Error('code still exists');
});

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll rule checks passed.');
process.exit(failures ? 1 : 0);
