import { Link } from 'react-router-dom';
import { useContacts } from '../hooks/useCurrent';
import { UserAvatar } from './Avatar';
import { CheckIcon } from './Icons';

interface Props {
  legend: string;
  hint?: string;
  value: string[];
  onChange: (ids: string[]) => void;
  /** Called when the "join a group" link is followed (e.g. to close a dialog). */
  onNavigate?: () => void;
}

/** Tappable photo chips (checkboxes) for everyone who shares a group with you. */
export function PeoplePicker({ legend, hint = 'Optional. Tap everyone who was there.', value, onChange, onNavigate }: Props) {
  const contacts = useContacts();
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <fieldset>
      <legend className="text-sm font-bold">{legend}</legend>
      {contacts.length === 0 ? (
        <p className="mt-2 text-sm text-text-secondary">
          Join a group to tag friends.{' '}
          <Link to="/groups" onClick={onNavigate} className="rounded-xs text-text-primary underline hover:text-accent">
            Create or join a group
          </Link>
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-text-secondary">{hint}</p>
          <ul className="mt-3 flex flex-wrap gap-3">
            {contacts.map((c) => {
              const on = value.includes(c.id);
              return (
                <li key={c.id}>
                  <label
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-full border py-1 pl-1 pr-5 text-sm transition-colors duration-instant has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                      on ? 'border-accent bg-accent/20 font-bold' : 'border-text-secondary/60 hover:border-text-primary hover:bg-text-primary/10'
                    }`}
                  >
                    <input type="checkbox" checked={on} onChange={() => toggle(c.id)} className="sr-only" />
                    <UserAvatar userId={c.id} />
                    {c.name}
                    {on && <CheckIcon width={16} height={16} className="text-accent" />}
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </fieldset>
  );
}
