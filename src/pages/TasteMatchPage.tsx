import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { CheckIcon, HeartIcon, PlusIcon } from '../components/Icons';
import { MovieImage } from '../components/MovieImage';
import { EmptyState, Page } from '../components/Page';
import { toMovies, useLookup } from '../hooks/useCatalogData';
import { useCurrentUser } from '../hooks/useCurrent';
import { useTasteMatches } from '../hooks/useTasteMatches';
import { hasTaste, type TasteMatch } from '../lib/taste';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import type { Movie } from '../types';

const SLIDE_MS = 6000;

// Each slide gets its own backdrop, all built from the accent and black tokens.
const BACKDROPS = [
  'radial-gradient(120% 80% at 0% 0%, #7a62e8 0%, #2a1f66 45%, #000 100%)',
  'linear-gradient(160deg, #000 0%, #1d1547 55%, #6b52dc 100%)',
  'radial-gradient(90% 70% at 50% 35%, #7a62e8 0%, #3b2c8f 40%, #000 100%)',
  'linear-gradient(200deg, #6b52dc 0%, #141414 60%, #000 100%)',
  'radial-gradient(100% 90% at 100% 100%, #7a62e8 0%, #1d1547 50%, #000 100%)',
  'linear-gradient(140deg, #141414 0%, #2a1f66 50%, #7a62e8 100%)',
];

interface Slide {
  key: string;
  label: string;
  body: ReactNode;
}

/** Spotify Wrapped-style story that reveals who has the most similar movie taste to you. */
export default function TasteMatchPage() {
  const me = useCurrentUser();
  const { me: myTaste, matches } = useTasteMatches();
  const [params] = useSearchParams();
  const withId = params.get('with');

  if (!hasTaste(myTaste)) {
    return (
      <Page title="Movie Match">
        <EmptyState
          title="We need a bit more to go on"
          text="Swipe on a few movies, pick your favourite films or write a review. Then we can find the person whose taste is closest to yours."
          action={{ to: '/swipe', label: 'Start swiping' }}
        />
      </Page>
    );
  }
  if (matches.length === 0) {
    return (
      <Page title="Movie Match">
        <EmptyState title="No one to match with yet" text="Nobody else has swiped, reviewed or picked favourites yet. Invite friends to a group and check back." action={{ to: '/groups', label: 'Go to groups' }} />
      </Page>
    );
  }

  const featured = matches.find((m) => m.user.id === withId) ?? matches[0];
  // Keyed so switching account or person restarts the story from the top.
  return <Story key={`${me.id}:${featured.user.id}`} featured={featured} matches={matches} genres={myTaste.genres} isTop={featured === matches[0]} />;
}

function Story({ featured, matches, genres, isTop }: { featured: TasteMatch; matches: TasteMatch[]; genres: [string, number][]; isTop: boolean }) {
  const me = useCurrentUser();
  const lookup = useLookup();
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const them = featured.user;

  const slides = useMemo<Slide[]>(() => {
    const shared = toMovies(featured.shared, lookup).slice(0, 4);
    const recs = toMovies(featured.recommendations, lookup).slice(0, 3);
    const clash = featured.clash ? lookup[featured.clash.movieId] : undefined;
    const list: Slide[] = [
      {
        key: 'intro',
        label: 'Intro',
        body: (
          <>
            <Kicker>Kelab Movie Match</Kicker>
            <BigLine>{me.name}, your taste has a twin.</BigLine>
            <p className="text-md">We looked at your favourite films, swipes, reviews and wishlist, and compared them with everyone on Kelab Movie.</p>
          </>
        ),
      },
    ];
    if (genres.length) {
      list.push({
        key: 'genres',
        label: 'Your taste',
        body: (
          <>
            <Kicker>Your taste, in genres</Kicker>
            <BigLine>You’re a {genres[0][0]} person.</BigLine>
            <ol className="w-full space-y-5">
              {genres.slice(0, 4).map(([g, share], i) => (
                <li key={g}>
                  <div className="flex justify-between text-sm font-bold">
                    <span>
                      {i + 1}. {g}
                    </span>
                    <span>{Math.round(share * 100)}%</span>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-text-primary/15">
                    <motion.div
                      className="h-full rounded-full bg-text-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, share * 100)}%` }}
                      transition={{ delay: 0.2 + i * 0.15, duration: 0.6 }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          </>
        ),
      });
    }
    list.push({
      key: 'reveal',
      label: 'Your match',
      body: (
        <div className="flex flex-col items-center gap-6 text-center">
          <Kicker>{isTop ? 'Your movie twin is…' : 'You and…'}</Kicker>
          <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.3 }}>
            <Avatar name={them.name} src={them.avatar} size="xl" />
          </motion.div>
          <p className="text-xl font-bold">{them.name}</p>
          <motion.p
            className="font-display text-[96px] leading-none"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.5 }}
          >
            {featured.percent}%
          </motion.p>
          <p className="rounded-full bg-text-primary px-7 py-2 text-sm font-bold text-surface-base">{featured.label}</p>
        </div>
      ),
    });
    if (shared.length || featured.sharedGenres.length) {
      list.push({
        key: 'shared',
        label: 'What you share',
        body: (
          <>
            <Kicker>You both love</Kicker>
            {shared.length > 0 ? (
              <>
                <BigLine>
                  {shared.length === 1 ? shared[0].title : `${shared.length} of the same films`}
                </BigLine>
                <PosterRow movies={shared} />
              </>
            ) : (
              <BigLine>No films in common yet, but the same shelves.</BigLine>
            )}
            {featured.sharedGenres.length > 0 && (
              <p className="text-md">
                And you both lean <strong>{joinWords(featured.sharedGenres)}</strong>.
              </p>
            )}
          </>
        ),
      });
    }
    if (clash) {
      list.push({
        key: 'clash',
        label: 'Where you differ',
        body: (
          <>
            <Kicker>Not everything lines up</Kicker>
            <BigLine>
              {featured.clash!.youLiked ? `You liked ${clash.title}. ${them.name} didn’t.` : `${them.name} liked ${clash.title}. You didn’t.`}
            </BigLine>
            <PosterRow movies={[clash]} />
            <p className="text-md">Good debate material for your next movie night.</p>
          </>
        ),
      });
    }
    if (recs.length) {
      list.push({
        key: 'recs',
        label: 'Watch next',
        body: (
          <>
            <Kicker>Picked by your twin</Kicker>
            <BigLine>{them.name} thinks you’d like these.</BigLine>
            <PosterRow movies={recs} clickable />
            <p className="text-sm">Tap a poster to see details.</p>
          </>
        ),
      });
    }
    list.push({ key: 'ranking', label: 'Everyone', body: <Ranking matches={matches} featuredId={them.id} onReplay={() => setIndex(0)} /> });
    return list;
  }, [featured, matches, genres, isTop, lookup, me.name, them]);

  const last = slides.length - 1;
  const go = (i: number) => setIndex(Math.max(0, Math.min(last, i)));
  const autoplay = !reduceMotion && !paused && index < last;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(last, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last]);

  const slide = slides[index];

  return (
    <main id="main" tabIndex={-1} className="flex min-h-screen flex-col items-center px-page pb-24 pt-20 focus:outline-none md:pb-16 md:pt-24">
      <h1 className="sr-only">Movie Match</h1>
      <section
        aria-roledescription="carousel"
        aria-label="Your movie match"
        className="relative flex h-[min(74vh,720px)] min-h-[480px] md:h-[min(80vh,720px)] md:min-h-[560px] w-full max-w-md flex-col overflow-hidden rounded-xl shadow-card"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerCancel={() => setPaused(false)}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={slide.key + '-bg'}
            className="absolute inset-0"
            style={{ background: BACKDROPS[index % BACKDROPS.length] }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        </AnimatePresence>

        {/* Progress: the current bar fills over SLIDE_MS, then the story moves on. */}
        <div className="relative z-10 flex gap-2 px-7 pt-7" aria-hidden>
          {slides.map((s, i) => (
            <div key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-text-primary/30">
              {i < index || (i === index && !autoplay && (reduceMotion || index === last)) ? (
                <div className="h-full w-full bg-text-primary" />
              ) : i === index ? (
                <div
                  key={`${index}`}
                  className="h-full bg-text-primary"
                  style={{ animation: `match-progress ${SLIDE_MS}ms linear forwards`, animationPlayState: autoplay ? 'running' : 'paused' }}
                  onAnimationEnd={() => go(index + 1)}
                />
              ) : null}
            </div>
          ))}
        </div>

        <div className="relative z-10 flex flex-1 flex-col overflow-y-auto">
          {/* Invisible tap zones like a story: left third goes back, right third goes forward. Arrow keys work too. */}
          {index > 0 && <button type="button" aria-label="Previous slide" className="absolute inset-y-0 left-0 w-1/3 rounded-xl" onClick={() => go(index - 1)} />}
          {index < last && <button type="button" aria-label="Next slide" className="absolute inset-y-0 right-0 w-1/3 rounded-xl" onClick={() => go(index + 1)} />}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.key}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
              className="pointer-events-none relative flex flex-1 flex-col justify-center gap-7 p-8 [&_a]:pointer-events-auto [&_button]:pointer-events-auto"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.35 }}
            >
              {slide.body}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {slides.length}: {slide.label}
      </p>
    </main>
  );
}

function Ranking({ matches, featuredId, onReplay }: { matches: TasteMatch[]; featuredId: string; onReplay: () => void }) {
  const me = useCurrentUser();
  const showToast = useUI((s) => s.showToast);
  const following = useStore((s) => s.following[me.id] ?? []);
  const toggleFollow = useStore((s) => s.toggleFollow);
  const lookup = useLookup();
  const featured = matches.find((m) => m.user.id === featuredId)!;
  const iFollow = following.includes(featuredId);

  const share = async () => {
    const film = featured.shared.map((id) => lookup[id]).find(Boolean);
    const text = `${me.name} × ${featured.user.name}: ${featured.percent}% movie match on Kelab Movie (${featured.label}).${film ? ` We both love ${film.title}.` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied your match to the clipboard');
    } catch {
      showToast('Couldn’t copy. Your browser blocked the clipboard.');
    }
  };

  return (
    <>
      <Kicker>Your matches, ranked</Kicker>
      <ol className="w-full space-y-3">
        {matches.map((m, i) => (
          <li key={m.user.id}>
            <Link
              to={`/match?with=${m.user.id}`}
              className={`flex items-center gap-5 rounded-md px-5 py-3 transition-colors duration-instant hover:bg-text-primary/15 ${m.user.id === featuredId ? 'bg-text-primary/20' : 'bg-surface-base/40'}`}
            >
              <span className="w-5 text-sm font-bold">{i + 1}</span>
              <Avatar name={m.user.name} src={m.user.avatar} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{m.user.name}</span>
                <span className="block text-xs">{m.label}</span>
              </span>
              <span className="font-display text-lg">{m.percent}%</span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-5">
        <Button size="sm" variant="primary" icon={<HeartIcon width={16} height={16} />} onClick={share}>
          Share
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={iFollow ? <CheckIcon width={16} height={16} /> : <PlusIcon width={16} height={16} />}
          aria-pressed={iFollow}
          onClick={() => showToast(toggleFollow(featuredId) ? `You're following ${featured.user.name}` : `Unfollowed ${featured.user.name}`)}
        >
          {iFollow ? 'Following' : `Follow ${featured.user.name}`}
        </Button>
        <Button size="sm" variant="ghost" icon={null} onClick={onReplay}>
          Replay
        </Button>
        <Link to={`/profile/${featuredId}`} className="inline-flex min-h-10 items-center rounded-sm px-3 text-xs font-bold underline hover:text-text-primary/80">
          View profile
        </Link>
      </div>
    </>
  );
}

function PosterRow({ movies, clickable = false }: { movies: Movie[]; clickable?: boolean }) {
  const openDetails = useUI((s) => s.openDetails);
  return (
    <ul className="flex gap-5">
      {movies.map((m, i) => (
        <motion.li
          key={m.id}
          className="w-1/4 min-w-[72px] max-w-[110px]"
          initial={{ opacity: 0, y: 20, rotate: i % 2 ? 4 : -4 }}
          animate={{ opacity: 1, y: 0, rotate: i % 2 ? 2 : -2 }}
          transition={{ delay: 0.2 + i * 0.12 }}
        >
          {clickable ? (
            <button type="button" onClick={() => openDetails(m.id)} aria-label={`${m.title}: details`} className="block w-full rounded-xs">
              <MovieImage src={m.poster} alt="" title={m.title} className="aspect-[2/3] w-full rounded-xs shadow-card" />
            </button>
          ) : (
            <MovieImage src={m.poster} alt={m.title} title={m.title} className="aspect-[2/3] w-full rounded-xs shadow-card" />
          )}
        </motion.li>
      ))}
    </ul>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-bold uppercase tracking-[0.2em]">{children}</p>;
}

function BigLine({ children }: { children: ReactNode }) {
  return <p className="text-balance font-display text-[40px] uppercase leading-[1.05]">{children}</p>;
}

function joinWords(words: string[]) {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
