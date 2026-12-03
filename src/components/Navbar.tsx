import { useEffect, useState, type ComponentType, type SVGProps } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useCurrentGroup, useCurrentUser } from '../hooks/useCurrent';
import { GroupPhoto } from './groups/GroupPhoto';
import { useStore } from '../store/useStore';
import { firebaseEnabled } from '../lib/firebase';
import { AccountMenu } from './AccountMenu';
import { UserAvatar } from './Avatar';
import { Logo } from './Logo';
import { BookmarkIcon, CardsIcon, ChevronDownIcon, HomeIcon, SearchIcon, StarIcon, UserIcon, UsersIcon } from './Icons';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

// Same five destinations on desktop (top links) and mobile (bottom tabs, max 5).
// Groups is reached from the group button in the header on both.
const links: NavItem[] = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/swipe', label: 'Swipe', icon: CardsIcon },
  { to: '/reviews', label: 'Reviews', icon: StarOutlineIcon },
  { to: '/watchlist', label: 'Watchlist', icon: BookmarkIcon },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];
const tabs = links;

function StarOutlineIcon(p: SVGProps<SVGSVGElement>) {
  return <StarIcon {...p} filled={false} />;
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const user = useCurrentUser();
  const group = useCurrentGroup();
  const users = useStore((s) => s.users);
  const switchUser = useStore((s) => s.switchUser);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-normal ${
          scrolled ? 'bg-surface-base' : 'bg-gradient-to-b from-surface-base/90 to-transparent'
        }`}
      >
        <div className="flex h-16 items-center gap-4 px-page md:h-20 md:gap-8">
          <Link to="/" aria-label="Kelab Movie home" className="shrink-0 rounded-xs px-1 py-1">
            <Logo />
          </Link>

          {/* Desktop links */}
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex gap-7">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.to === '/'}
                    className={({ isActive }) =>
                      `relative block rounded-xs py-2 text-sm transition-colors duration-instant after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:transition-colors after:duration-instant ${
                        isActive
                          ? 'font-bold text-accent after:bg-accent'
                          : 'text-text-primary after:bg-transparent hover:text-text-primary/75 hover:after:bg-text-primary/40'
                      }`
                    }
                  >
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-3 md:gap-5">
            <Link
              to="/search"
              aria-label="Search movies"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-instant hover:bg-text-primary/10 active:bg-text-primary/20"
            >
              <SearchIcon width={22} height={22} />
            </Link>
            {/* Mobile: icon-only Groups button (the desktop pill below shows the group name). */}
            <Link
              to="/groups"
              aria-label={group ? `Current group: ${group.name}. Manage groups` : 'Join or create a group'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-instant hover:bg-text-primary/10 active:bg-text-primary/20 md:hidden"
            >
              <UsersIcon width={22} height={22} />
            </Link>
            <Link
              to="/groups"
              className="hidden max-w-[12rem] items-center gap-2 truncate rounded-full border border-text-secondary px-5 py-2 text-xs font-bold transition-colors duration-instant hover:border-text-primary hover:bg-text-primary/10 active:bg-text-primary/20 md:inline-flex"
              aria-label={group ? `Current group: ${group.name}. Manage groups` : 'Join or create a group'}
            >
              {group?.photo ? <GroupPhoto name={group.name} src={group.photo} size="xs" /> : <UsersIcon width={16} height={16} />}
              <span className="truncate">{group ? group.name : 'Join a group'}</span>
            </Link>

            {firebaseEnabled ? (
              <AccountMenu />
            ) : (
            /* User switcher (demo mode): avatar + native select in one pill, so it stays keyboard and screen-reader friendly */
            <div className="relative flex h-11 items-center rounded-full border border-text-secondary pl-1 pr-3 transition-colors duration-instant hover:border-text-primary has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
              <UserAvatar userId={user.id} />
              <label htmlFor="switch-user" className="sr-only">
                Switch user
              </label>
              <select
                id="switch-user"
                value={user.id}
                onChange={(e) => switchUser(e.target.value)}
                className="max-w-[6.5rem] cursor-pointer appearance-none bg-transparent py-2 pl-3 pr-6 text-xs font-bold text-text-primary focus:outline-none"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id} className="bg-surface-strong">
                    {u.name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon width={16} height={16} className="pointer-events-none absolute right-3" />
            </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-text-secondary/30 bg-surface-base md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="grid grid-cols-5">
          {tabs.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-instant active:bg-text-primary/10 ${
                    isActive ? 'font-bold text-accent' : 'text-text-primary'
                  }`
                }
              >
                <Icon width={22} height={22} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
