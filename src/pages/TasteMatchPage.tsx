import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { CheckIcon, HeartIcon, PlusIcon } from '../components/Icons';
import { EmptyState, Page } from '../components/Page';
import { Fireworks } from '../components/sticker/Fireworks';
import { useLookup } from '../hooks/useCatalogData';
import { useCurrentUser } from '../hooks/useCurrent';
import { useTasteMatches } from '../hooks/useTasteMatches';
import { hasTaste, type TasteMatch } from '../lib/taste';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';

// Three.js is heavy: load it only when someone opens the match page.
const HoloSticker = lazy(() => import('../components/sticker/HoloSticker').then((m) => ({ default: m.HoloSticker })));

/** Reveals who has the most similar movie taste to you, printed under a holographic sticker you peel back. */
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
  // Keyed so switching account or person starts with the sticker stuck down again.
  return <StickerMatch key={`${me.id}:${featured.user.id}`} featured={featured} matches={matches} isTop={featured === matches[0]} />;
}

function StickerMatch({ featured, matches, isTop }: { featured: TasteMatch; matches: TasteMatch[]; isTop: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const reduceMotion = useReducedMotion();
  const them = featured.user;
  const twin = useMemo(() => ({ name: them.name, avatar: them.avatar, percent: featured.percent, label: featured.label }), [them.name, them.avatar, featured.percent, featured.label]);

  return (
    <main id="main" tabIndex={-1} className="flex min-h-screen flex-col items-center overflow-x-clip px-page pb-24 pt-20 focus:outline-none md:pb-16 md:pt-24">
      <h1 className="text-center font-display text-xl uppercase md:text-hero">{isTop ? 'Find your movie twin' : `You and ${them.name}`}</h1>
      <p className="mt-2 text-center text-sm text-text-secondary">
        {revealed ? (isTop ? 'Here’s who matches you best.' : `How your taste lines up with ${them.name}.`) : 'Peel the sticker off from any corner or edge to see who it is.'}
      </p>

      <div className="relative z-10 mt-10 w-full max-w-[min(600px,64vh)]">
        <Suspense fallback={<div className="aspect-square w-full" />}>
          <HoloSticker
            twin={twin}
            onPeeledOff={() => {
              setRevealed(true);
              if (!reduceMotion) setCelebrating(true);
            }}
          />
        </Suspense>
      </div>

      {revealed && (
        <motion.div
          className="mt-10 flex w-full max-w-md flex-col items-center gap-7"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="text-center text-md" aria-live="polite">
            {isTop ? 'Your movie twin is ' : 'You and '}
            <strong>{them.name}</strong>
            {isTop ? '' : ' are a'}: {featured.percent}% match, {featured.label.toLowerCase()}.
          </p>
          <Ranking matches={matches} featuredId={them.id} />
        </motion.div>
      )}
      {celebrating && <Fireworks onDone={() => setCelebrating(false)} />}
    </main>
  );
}

function Ranking({ matches, featuredId }: { matches: TasteMatch[]; featuredId: string }) {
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
        <Link to={`/profile/${featuredId}`} className="inline-flex min-h-10 items-center rounded-sm px-3 text-xs font-bold underline hover:text-text-primary/80">
          View profile
        </Link>
      </div>
    </>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-bold uppercase tracking-[0.2em]">{children}</p>;
}
