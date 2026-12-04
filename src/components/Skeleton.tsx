/** Shimmering placeholder block. Size and shape come from `className`. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`shimmer rounded-xs ${className}`} />;
}

export function SkeletonPoster() {
  return <Skeleton className="aspect-[2/3] w-full" />;
}

/** Poster with a title and a second line under it, like a poster in a grid. */
export function SkeletonPosterCard({ lines = 2 }: { lines?: number }) {
  return (
    <div aria-hidden className="flex flex-col gap-2">
      <SkeletonPoster />
      <Skeleton className="h-3 w-4/5" />
      {lines > 1 && <Skeleton className="h-3 w-2/5" />}
    </div>
  );
}

/** Review or list card: small poster beside a few lines of text. */
export function SkeletonMediaCard() {
  return (
    <div aria-hidden className="flex gap-6 rounded-md bg-surface-strong p-5">
      <Skeleton className="aspect-[2/3] w-20 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
      </div>
    </div>
  );
}

/** Announces loading once for a group of skeletons. */
export function SkeletonStatus({ label }: { label: string }) {
  return (
    <span role="status" className="sr-only">
      {label}
    </span>
  );
}
