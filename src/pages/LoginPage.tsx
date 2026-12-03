import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { MovieImage } from '../components/MovieImage';
import { SpinnerIcon } from '../components/Icons';
import { usePool } from '../hooks/useCatalogData';
import { useSession } from '../lib/sync';
import { motionSeconds } from '../theme/tokens';
import type { Movie } from '../types';

// Google sign-in through Firebase Auth. Without Firebase keys (local demo mode) the button just goes home.

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

/** Columns of posters drifting up and down behind the card. */
function PosterWall({ movies }: { movies: Movie[] }) {
  const posters = movies.filter((m) => m.poster).slice(0, 30);
  const cols = 6;
  const columns = Array.from({ length: cols }, (_, c) => posters.filter((_, i) => i % cols === c));

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <div className="absolute -inset-x-[10%] -inset-y-1/4 flex -rotate-6 gap-5">
        {columns.map((col, c) => (
          <div key={c} className="min-w-0 flex-1 overflow-hidden">
            <div className={`flex flex-col gap-5 ${c % 2 ? 'poster-drift-down' : 'poster-drift-up'}`}>
              {/* Doubled so the loop is seamless. */}
              {(col.length ? [...col, ...col] : Array.from({ length: 10 }, () => null)).map((m, i) =>
                m ? (
                  <MovieImage key={i} src={m.poster} alt="" title={m.title} className="aspect-[2/3] w-full rounded-sm" />
                ) : (
                  <div key={i} className="shimmer aspect-[2/3] w-full rounded-sm" />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-surface-base/45" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,theme(colors.surface.base/60%)_0%,transparent_45%,theme(colors.surface.base/85%)_100%)]" />
    </div>
  );
}

export default function LoginPage() {
  const movies = usePool();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [loading, setLoading] = useState(false);
  const signup = mode === 'signup';
  const { status, error, signIn } = useSession();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';

  const continueWithGoogle = async () => {
    setLoading(true);
    const ok = await signIn();
    setLoading(false);
    if (ok) navigate(from, { replace: true });
  };

  // Already signed in (e.g. opened /login directly): skip the card.
  if (status === 'ready' && !loading) return <Navigate to={from} replace />;

  return (
    <main id="main" className="relative flex min-h-screen items-center justify-center overflow-hidden px-page py-16">
      <PosterWall movies={movies} />

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: motionSeconds.normal, ease: 'easeOut' }}
        aria-labelledby="auth-title"
        className="relative w-full max-w-md rounded-2xl border border-text-primary/10 bg-surface-strong/80 px-8 py-12 shadow-card backdrop-blur-md md:px-12"
      >
        <Link to="/" aria-label="Kelab Movie home" className="mx-auto block w-fit">
          <Logo />
        </Link>

        <h1 id="auth-title" className="mt-10 text-center text-xl font-bold leading-tight tracking-tight">
          {signup ? 'Join the club' : 'Welcome back'}
        </h1>
        <p className="mx-auto mt-4 max-w-xs text-center text-sm text-text-secondary">
          {signup
            ? 'Swipe with your friends, match on a movie, and stop scrolling for an hour every Friday.'
            : 'Pick up where your group left off. Your matches and watchlist are waiting.'}
        </p>

        <button
          type="button"
          onClick={continueWithGoogle}
          disabled={loading}
          aria-busy={loading || undefined}
          className="mt-10 flex min-h-12 w-full items-center justify-center gap-5 rounded-full bg-text-primary px-7 py-4 text-sm font-bold text-surface-base transition-colors duration-instant hover:bg-text-primary/85 motion-safe:active:scale-[0.98] disabled:cursor-progress disabled:opacity-80"
        >
          {loading ? <SpinnerIcon /> : <GoogleMark />}
          {loading ? 'Connecting to Google…' : signup ? 'Sign up with Google' : 'Continue with Google'}
        </button>

        {error && (
          <p role="alert" className="mt-5 text-center text-sm font-bold text-accent">
            {error}
          </p>
        )}

        <p className="mt-8 text-center text-sm text-text-secondary">
          {signup ? 'Already a member?' : 'New to Kelab Movie?'}{' '}
          <button
            type="button"
            onClick={() => setMode(signup ? 'signin' : 'signup')}
            className="font-bold text-text-primary underline decoration-accent decoration-2 underline-offset-4 hover:text-accent"
          >
            {signup ? 'Sign in' : 'Create an account'}
          </button>
        </p>

        <p className="mt-10 border-t border-text-primary/10 pt-7 text-center text-xs text-text-secondary">
          By continuing you agree to our Terms and Privacy Policy. We only use your Google name and photo.
        </p>
      </motion.section>
    </main>
  );
}
