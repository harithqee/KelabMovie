import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { UserAvatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { CheckIcon, PencilIcon, PlusIcon } from '../components/Icons';
import { EditGroupModal } from '../components/groups/EditGroupModal';
import { GroupPhoto } from '../components/groups/GroupPhoto';
import { Page } from '../components/Page';
import { useCurrentGroup, useCurrentUser, wait } from '../hooks/useCurrent';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { firebaseEnabled } from '../lib/firebase';
import type { Group } from '../types';

const inputClass =
  'mt-2 w-full rounded-sm border bg-surface-base px-5 py-3 text-sm text-text-primary placeholder:text-text-secondary hover:border-text-primary aria-[invalid=true]:border-accent';

export default function GroupsPage() {
  const user = useCurrentUser();
  const current = useCurrentGroup();
  const groups = useStore((s) => s.groups);
  const users = useStore((s) => s.users);
  const { switchGroup, createGroup, joinGroup } = useStore.getState();
  const showToast = useUI((s) => s.showToast);

  const myGroups = groups.filter((g) => g.memberIds.includes(user.id));
  const nameOf = (id: string) => users.find((u) => u.id === id)?.name ?? '?';

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [joining, setJoining] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing: Group | undefined = myGroups.find((g) => g.id === editingId);

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setNameError('Give your group a name, like "Family".');
    setNameError('');
    setCreating(true);
    await wait();
    const g = createGroup(name.trim());
    setCreating(false);
    setName('');
    showToast(`Created ${g.name}. Share code ${g.code} to invite people.`);
  };

  const onJoin = async (e: FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(clean)) return setCodeError('Codes are exactly 6 letters or numbers.');
    setCodeError('');
    setJoining(true);
    await wait();
    let result;
    try {
      result = await joinGroup(clean);
    } catch {
      setJoining(false);
      return setCodeError("Couldn't join right now. Check your connection and try again.");
    }
    setJoining(false);
    if (result === 'not-found') return setCodeError(`No group found with code ${clean}. Check the code and try again.`);
    setCode('');
    showToast(result === 'joined' ? 'You joined the group.' : "You're already in that group. Switched to it.");
  };

  return (
    <Page title="Groups" subtitle="Swipe, match and review with the people in your group.">
      <section aria-labelledby="my-groups">
        <h2 id="my-groups" className="text-md font-bold">
          Your groups
        </h2>
        {myGroups.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">You're not in any groups yet. Create one or join with a code below.</p>
        ) : (
          <ul className="mt-5 grid gap-5 md:grid-cols-2">
            {myGroups.map((g) => {
              const isCurrent = current?.id === g.id;
              return (
                <li key={g.id} className={`rounded-md bg-surface-strong p-7 ${isCurrent ? 'ring-2 ring-accent' : ''}`}>
                  <div className="flex flex-wrap items-start justify-between gap-5">
                    <div className="flex min-w-0 items-center gap-6">
                      <GroupPhoto name={g.name} src={g.photo} />
                      <div className="min-w-0">
                        <h3 className="truncate text-md font-bold">{g.name}</h3>
                        <p className="mt-1 text-sm text-text-secondary">
                          Code <span className="font-bold tracking-widest text-text-primary">{g.code}</span>
                        </p>
                      </div>
                    </div>
                    {isCurrent ? (
                      <span className="inline-flex items-center gap-2 rounded-full border border-accent px-5 py-1 text-xs font-bold">
                        <CheckIcon width={16} height={16} /> Current group
                      </span>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => switchGroup(g.id)} aria-label={`Switch to ${g.name}`}>
                        Switch to group
                      </Button>
                    )}
                  </div>
                  {g.description && <p className="mt-5 text-sm">{g.description}</p>}
                  <div className="mt-5 text-sm">
                    <span className="text-text-secondary">Members</span>
                    <ul className="mt-3 flex flex-wrap gap-3" aria-label={`Members of ${g.name}`}>
                      {g.memberIds.map((id) => (
                        <li key={id}>
                          <Link
                            to={`/profile/${id}`}
                            className="inline-flex min-h-11 items-center gap-3 rounded-full border border-text-secondary/50 py-1 pl-1 pr-5 transition-colors duration-instant hover:border-text-primary hover:bg-text-primary/10 active:bg-text-primary/20"
                          >
                            <UserAvatar userId={id} />
                            {id === user.id ? 'You' : nameOf(id)}
                            {id === g.adminId && (
                              <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold leading-none">Admin</span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-6 border-t border-text-primary/10 pt-5">
                    {g.adminId === user.id ? (
                      <Button size="sm" variant="ghost" icon={<PencilIcon width={16} height={16} />} onClick={() => setEditingId(g.id)} aria-label={`Edit ${g.name}`}>
                        Edit group
                      </Button>
                    ) : (
                      <p className="text-xs text-text-secondary">Only {nameOf(g.adminId)}, the admin, can change this group’s photo and details.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="mt-12 grid gap-8 md:grid-cols-2">
        <form onSubmit={onCreate} noValidate className="rounded-md bg-surface-strong p-7">
          <h2 className="text-md font-bold">Create a group</h2>
          <label htmlFor="group-name" className="mt-5 block text-sm">
            Group name
          </label>
          <input
            id="group-name"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            placeholder="Family"
            aria-invalid={!!nameError}
            aria-describedby={nameError ? 'group-name-error' : undefined}
            className={`${inputClass} border-text-secondary`}
          />
          {nameError && (
            <p id="group-name-error" role="alert" className="mt-2 text-sm font-bold">
              {nameError}
            </p>
          )}
          <Button type="submit" className="mt-6" loading={creating} icon={<PlusIcon />}>
            Create group
          </Button>
        </form>

        <form onSubmit={onJoin} noValidate className="rounded-md bg-surface-strong p-7">
          <h2 className="text-md font-bold">Join with a code</h2>
          <label htmlFor="group-code" className="mt-5 block text-sm">
            6-character code
          </label>
          <input
            id="group-code"
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="FAM42X"
            aria-invalid={!!codeError}
            aria-describedby={`group-code-hint${codeError ? ' group-code-error' : ''}`}
            className={`${inputClass} border-text-secondary uppercase tracking-widest`}
          />
          <p id="group-code-hint" className="mt-2 text-sm text-text-secondary">
            {firebaseEnabled
              ? 'Ask a member for the code shown on their Groups page.'
              : 'Demo mode: codes only work for groups made on this device.'}
          </p>
          {codeError && (
            <p id="group-code-error" role="alert" className="mt-2 text-sm font-bold">
              {codeError}
            </p>
          )}
          <Button type="submit" variant="secondary" className="mt-6" loading={joining}>
            Join group
          </Button>
        </form>
      </div>

      {editing && <EditGroupModal group={editing} open={!!editing} onClose={() => setEditingId(null)} />}
    </Page>
  );
}
