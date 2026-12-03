import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useContacts, useCurrentUser } from '../hooks/useCurrent';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { User } from '../types';
import { UserAvatar } from './Avatar';

const SHOWN = 6;

/** People whose name matches the search: names starting with the term come first, then people you know. */
export function usePeopleSearch(term: string): User[] {
  const users = useStore((s) => s.users);
  const me = useCurrentUser();
  const contacts = useContacts();
  return useMemo(() => {
    const t = term.trim().toLowerCase();
    if (!t) return [];
    const known = new Set(contacts.map((u) => u.id));
    const rank = (u: User) => {
      const name = u.name.toLowerCase();
      const word = name.split(/\s+/).some((w) => w.startsWith(t));
      return (name.startsWith(t) ? 0 : word ? 1 : 2) * 2 + (known.has(u.id) ? 0 : 1);
    };
    return users
      .filter((u) => u.id !== me.id && u.name.toLowerCase().includes(t))
      .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  }, [term, users, me.id, contacts]);
}

export function PeopleResults({ people }: { people: User[] }) {
  const [showAll, setShowAll] = useState(false);
  if (people.length === 0) return null;
  const shown = showAll ? people : people.slice(0, SHOWN);

  return (
    <section aria-labelledby="people-results" className="mt-8">
      <h2 id="people-results" className="text-md font-bold">
        People <span className="font-normal text-text-secondary">({people.length})</span>
      </h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((u) => (
          <PersonRow key={u.id} user={u} />
        ))}
      </ul>
      {people.length > SHOWN && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-4 rounded-full px-5 py-2 text-sm font-bold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
        >
          {showAll ? 'Show fewer people' : `Show all ${people.length} people`}
        </button>
      )}
    </section>
  );
}

function PersonRow({ user }: { user: User }) {
  const me = useCurrentUser();
  const iFollow = useStore((s) => (s.following[me.id] ?? []).includes(user.id));
  const followsMe = useStore((s) => (s.following[user.id] ?? []).includes(me.id));
  const sharesGroup = useStore((s) => s.groups.some((g) => g.memberIds.includes(me.id) && g.memberIds.includes(user.id)));
  const toggleFollow = useStore((s) => s.toggleFollow);
  const showToast = useUI((s) => s.showToast);

  const note = [sharesGroup && 'In your group', followsMe && 'Follows you'].filter(Boolean).join(' · ');

  const onFollow = () => {
    const now = toggleFollow(user.id);
    showToast(now ? `You're following ${user.name}` : `Unfollowed ${user.name}`);
  };

  return (
    <li className="flex items-center gap-5 rounded-md bg-surface-strong p-5">
      <Link to={`/profile/${user.id}`} className="group flex min-w-0 flex-1 items-center gap-5 rounded-sm">
        <UserAvatar userId={user.id} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold group-hover:text-accent group-hover:underline">{user.name}</p>
          {user.bio && <p className="truncate text-xs text-text-secondary">{user.bio}</p>}
          {note && <p className="mt-1 text-xs font-bold text-accent">{note}</p>}
        </div>
      </Link>
      <button
        type="button"
        onClick={onFollow}
        aria-pressed={iFollow}
        aria-label={`${iFollow ? 'Unfollow' : 'Follow'} ${user.name}`}
        className={`min-h-11 shrink-0 rounded-full px-5 py-2 text-xs font-bold transition-colors duration-instant motion-safe:active:scale-[0.97] ${
          iFollow
            ? 'border border-text-secondary text-text-primary hover:border-text-primary hover:bg-text-primary/10'
            : 'bg-text-primary text-surface-base hover:bg-text-primary/85'
        }`}
      >
        {iFollow ? 'Following' : 'Follow'}
      </button>
    </li>
  );
}
