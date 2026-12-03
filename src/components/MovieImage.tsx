import { useState } from 'react';

interface Props {
  src: string;
  /** Empty string = decorative (the surrounding control already names the movie). */
  alt: string;
  /** Shown on the fallback card when the image fails to load. */
  title: string;
  className?: string;
  eager?: boolean;
}

export function MovieImage({ src, alt, title, className = '', eager = false }: Props) {
  // Status is tied to the src it belongs to, so a new src starts as "loading".
  const [state, setState] = useState<{ src: string; status: 'loading' | 'loaded' | 'error' }>({ src, status: 'loading' });
  // No src (e.g. TMDB movie without a poster) goes straight to the fallback card.
  const status = !src ? 'error' : state.src === src ? state.status : 'loading';
  const setStatus = (s: 'loaded' | 'error') => setState({ src, status: s });

  if (status === 'error') {
    const a11y = alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true };
    return (
      <div {...a11y} className={`flex items-center justify-center bg-surface-strong p-5 text-center ${className}`}>
        <span className="line-clamp-3 text-sm font-bold text-text-primary">{title}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-surface-strong ${className}`}>
      {status === 'loading' && <div className="shimmer absolute inset-0" aria-hidden />}
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={`h-full w-full object-cover transition-opacity duration-normal ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

export function SkeletonPoster() {
  return <div className="shimmer aspect-[2/3] w-full rounded-xs" aria-hidden />;
}
