import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '../hooks/useCurrent';
import { useStore } from '../store/useStore';
import { UserAvatar } from './Avatar';

/** "Sam and Jordan" as profile links, each with a small profile photo before the name. */
export function PeopleLinks({ ids }: { ids: string[] }) {
  const users = useStore((s) => s.users);
  const me = useCurrentUser();
  const people = ids.map((id) => ({ id, name: id === me.id ? 'you' : (users.find((u) => u.id === id)?.name ?? 'someone') }));

  return (
    <>
      {people.map((p, i) => (
        <Fragment key={p.id}>
          {i > 0 && (i === people.length - 1 ? ' and ' : ', ')}
          <Link to={`/profile/${p.id}`} className="group inline-flex items-center gap-1 rounded-full align-middle font-bold">
            <UserAvatar userId={p.id} size="xs" />
            <span className="group-hover:text-accent group-hover:underline">{p.name}</span>
          </Link>
        </Fragment>
      ))}
    </>
  );
}
