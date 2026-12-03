import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useCurrentUser } from '../hooks/useCurrent';
import { useSession } from '../lib/sync';
import { motionSeconds } from '../theme/tokens';
import { UserAvatar } from './Avatar';
import { ChevronDownIcon, HeartIcon, UserIcon, UsersIcon } from './Icons';

const itemClass =
  'flex min-h-11 w-full items-center gap-4 rounded-sm px-5 py-3 text-left text-sm transition-colors duration-instant hover:bg-text-primary/10 focus-visible:bg-text-primary/10 active:bg-text-primary/20';

/** Signed-in account button: avatar + name, opening a small menu with profile links and Sign out. */
export function AccountMenu() {
  const user = useCurrentUser();
  const signOut = useSession((s) => s.signOut);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { pathname } = useLocation();

  // Close when navigating via one of the links.
  useEffect(() => setOpen(false), [pathname]);

  // Close on outside click or Escape (Escape returns focus to the button).
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-11 items-center gap-3 rounded-full border pl-1 pr-3 transition-colors duration-instant hover:border-text-primary active:bg-text-primary/10 ${
          open ? 'border-text-primary bg-text-primary/10' : 'border-text-secondary'
        }`}
      >
        <UserAvatar userId={user.id} />
        <span className="hidden max-w-[6.5rem] truncate text-xs font-bold md:inline">{user.name}</span>
        <ChevronDownIcon width={16} height={16} className={`transition-transform duration-fast ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: motionSeconds.fast, ease: 'easeOut' }}
            className="absolute right-0 top-full z-50 mt-3 w-64 rounded-md border border-text-primary/10 bg-surface-strong p-2 shadow-card"
          >
            <div className="flex items-center gap-4 px-5 pb-4 pt-3">
              <UserAvatar userId={user.id} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{user.name}</p>
                <p className="text-xs text-text-secondary">Signed in with Google</p>
              </div>
            </div>
            <div className="border-t border-text-primary/10 pt-2">
              <Link to="/profile" className={itemClass}>
                <UserIcon width={18} height={18} aria-hidden />
                Your profile
              </Link>
              <Link to="/match" className={itemClass}>
                <HeartIcon width={18} height={18} aria-hidden />
                Taste match
              </Link>
              <Link to="/groups" className={itemClass}>
                <UsersIcon width={18} height={18} aria-hidden />
                Your groups
              </Link>
            </div>
            <div className="mt-2 border-t border-text-primary/10 pt-2">
              <button type="button" onClick={onSignOut} disabled={signingOut} className={`${itemClass} font-bold text-accent disabled:opacity-60`}>
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
