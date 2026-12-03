const SIZES = {
  xs: 'h-[22px] w-[22px] rounded-xs text-xs',
  md: 'h-16 w-16 rounded-md text-lg',
  lg: 'h-28 w-28 rounded-lg text-xl',
};

/** Square group picture, or the group's initials on a purple tile. Decorative: the name is always shown nearby. */
export function GroupPhoto({ name, src, size = 'md' }: { name: string; src?: string; size?: keyof typeof SIZES }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-accent/25 font-bold text-text-primary ${SIZES[size]}`}
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials || '?'}
    </span>
  );
}
