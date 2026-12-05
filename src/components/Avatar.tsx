import { useState } from 'react';
import { useStore } from '../store/useStore';

const SIZES = {
  // Fixed px: the spacing scale's 6 is the 15px token, too small for a face.
  xs: 'h-[22px] w-[22px] border text-xs',
  sm: 'h-9 w-9 text-xs',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-xl',
};

type Size = keyof typeof SIZES;

/** Round avatar: the profile photo if there is one, otherwise initials. Decorative (the name is always shown nearby). */
export function Avatar({ name, src, size = 'sm' }: { name: string; src?: string; size?: Size }) {
  // A photo that fails to load shows initials instead of a broken image.
  const [failedSrc, setFailedSrc] = useState<string>();
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-accent bg-surface-strong font-bold text-text-primary ${SIZES[size]}`}
    >
      {src && failedSrc !== src ? (
        // No referrer: Google profile photos turn away requests that carry the page's address.
        <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} className="h-full w-full object-cover" />
      ) : (
        initials || '?'
      )}
    </span>
  );
}

/** Avatar for a user id: looks up their name and photo. */
export function UserAvatar({ userId, size }: { userId: string; size?: Size }) {
  const user = useStore((s) => s.users.find((u) => u.id === userId));
  return <Avatar name={user?.name ?? '?'} src={user?.avatar} size={size} />;
}
