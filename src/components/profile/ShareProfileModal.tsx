import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { useLookup } from '../../hooks/useCatalogData';
import { MAX_FAVOURITES } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import type { Movie, User } from '../../types';
import { Avatar } from '../Avatar';
import { Button, IconButton } from '../Button';
import { CheckIcon, DownloadIcon, LinkIcon, ShareIcon, XIcon } from '../Icons';
import { Logo } from '../Logo';
import { Modal } from '../Modal';
import { MovieImage } from '../MovieImage';

export function profileUrl(userId: string) {
  return `${window.location.origin}/profile/${userId}`;
}

/** A shareable profile card: photo, name, bio, favourite films and a QR code to the profile. */
export function ShareProfileModal({ user, isMe, onClose }: { user: User; isMe: boolean; onClose: () => void }) {
  const lookup = useLookup();
  const showToast = useUI((s) => s.showToast);
  const [copied, setCopied] = useState(false);
  const url = profileUrl(user.id);
  const favourites = (user.favourites ?? []).map((id) => lookup[id]).filter((m): m is Movie => !!m);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const cardRef = useRef<HTMLElement>(null);
  const [saving, setSaving] = useState(false);

  /** Renders the card (flat, without the glare and sheen) to a PNG and downloads it. */
  const saveImage = async () => {
    const node = cardRef.current;
    if (!node) return;
    setSaving(true);
    try {
      const dataUrl = await toPng(node, {
        pixelRatio: 3,
        // Refetch images: the browser's cached copies of posters were loaded without CORS headers and can't be read.
        cacheBust: true,
        style: { transform: 'none' },
        filter: (n) => !(n instanceof HTMLElement && 'noExport' in n.dataset),
        // A poster or photo that can't be fetched becomes blank instead of failing the whole image.
        imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${user.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'profile'}-kelab-movie.png`;
      a.click();
      showToast('Card saved as an image');
    } catch {
      showToast('Couldn’t save the image. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast('Profile link copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Couldn’t copy. Select the link and copy it yourself.');
    }
  };

  const share = async () => {
    try {
      await navigator.share({
        title: `${user.name} on Kelab Movie`,
        text: isMe ? 'Check out my favourite films on Kelab Movie' : `Check out ${user.name}’s favourite films on Kelab Movie`,
        url,
      });
    } catch {
      // Dismissed the share sheet: nothing to do.
    }
  };

  return (
    <Modal open onClose={onClose} labelledBy="share-profile-title" className="max-w-md">
      <div className="space-y-6 p-7 md:p-8">
        <h2 id="share-profile-title" className="pr-12 text-lg font-bold">
          Share {isMe ? 'your' : `${user.name}’s`} profile
        </h2>

        <TiltCard label={`Profile card for ${user.name}`} cardRef={cardRef}>
          <div className="flex items-start justify-between gap-5">
            <div className="flex min-w-0 items-center gap-5">
              <Avatar name={user.name} src={user.avatar} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-md font-bold">{user.name}</p>
                <p className="text-xs text-text-primary/70">Kelab Movie</p>
              </div>
            </div>
            <div className="shrink-0 scale-75 origin-top-right">
              <Logo />
            </div>
          </div>

          {user.bio ? (
            <p className="mt-6 line-clamp-4 whitespace-pre-line break-words text-sm">{user.bio}</p>
          ) : (
            <p className="mt-6 text-sm text-text-primary/70">{isMe ? 'No caption yet.' : `${user.name} hasn’t written a caption yet.`}</p>
          )}

          <p className="mt-7 text-xs font-bold uppercase tracking-wide text-text-primary/70">Favourite films</p>
          {favourites.length > 0 ? (
            <ul className="mt-3 grid grid-cols-4 gap-3">
              {favourites.slice(0, MAX_FAVOURITES).map((m) => (
                <li key={m.id}>
                  <MovieImage src={m.poster} alt={m.title} title={m.title} className="aspect-[2/3] w-full rounded-xs shadow-card" eager />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-text-primary/70">No favourites picked yet.</p>
          )}

          <div className="mt-7 flex items-center gap-6">
            <div className="shrink-0 rounded-md bg-text-primary p-3">
              <QRCodeSVG value={url} size={96} bgColor="#ffffff" fgColor="#000000" level="M" title={`QR code linking to ${user.name}’s profile`} />
            </div>
            <p className="text-sm">
              <span className="block font-bold">Scan to see {isMe ? 'my' : 'their'} profile</span>
              <span className="mt-1 block break-all text-xs text-text-primary/70">{url.replace(/^https?:\/\//, '')}</span>
            </p>
          </div>
        </TiltCard>

        <div className="flex flex-wrap gap-5">
          <Button variant="ghost" icon={copied ? <CheckIcon width={18} height={18} /> : <LinkIcon width={18} height={18} />} onClick={copy} className="flex-1">
            {copied ? 'Copied' : 'Copy link'}
          </Button>
          <Button variant="ghost" icon={<DownloadIcon width={18} height={18} />} loading={saving} onClick={saveImage} className="flex-1">
            {saving ? 'Saving…' : 'Save image'}
          </Button>
          {canNativeShare && (
            <Button variant="accent" icon={<ShareIcon width={18} height={18} />} onClick={share} className="flex-1">
              Share
            </Button>
          )}
        </div>
      </div>
      <IconButton label="Close" onClick={onClose} className="absolute right-5 top-5">
        <XIcon />
      </IconButton>
    </Modal>
  );
}

const MAX_TILT = 14; // degrees
const CARD_BG = '#000000';

/**
 * Card that tilts towards the pointer (mouse or finger) with a moving glare and holo sheen,
 * then springs back when released. Flat and static when the OS asks for reduced motion.
 */
function TiltCard({ label, cardRef, children }: { label: string; cardRef: RefObject<HTMLElement>; children: ReactNode }) {
  const reduce = useReducedMotion();
  // Pointer position across the card, 0..1 on each axis. 0.5 = centre.
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 220, damping: 18, mass: 0.6 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);
  const rotateY = useTransform(sx, [0, 1], [-MAX_TILT, MAX_TILT]);
  const rotateX = useTransform(sy, [0, 1], [MAX_TILT, -MAX_TILT]);
  const glareX = useTransform(sx, [0, 1], [0, 100]);
  const glareY = useTransform(sy, [0, 1], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.35), rgba(255,255,255,0) 55%)`;
  const sheenPos = useTransform(sx, [0, 1], [0, 100]);
  const sheen = useMotionTemplate`linear-gradient(115deg, transparent 20%, rgba(122,98,232,0.35) 35%, rgba(255,255,255,0.18) 45%, rgba(80,200,255,0.25) 55%, transparent 70%) ${sheenPos}% 50% / 250% 250%`;
  // Brighter the further the card leans, so the idle wobble shows the glare too.
  const glareOpacity = useTransform([sx, sy], ([x, y]: number[]) => Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 3));
  const [active, setActive] = useState(false);
  // Until the first touch, the card wobbles now and then and a hint sits under it.
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (reduce || touched) return;
    let running: { stop: () => void }[] = [];
    const wobble = () => {
      const opts = { duration: 1.8, ease: 'easeInOut' as const };
      running = [animate(px, [0.5, 0.15, 0.85, 0.5], opts), animate(py, [0.5, 0.75, 0.3, 0.5], opts)];
    };
    const first = window.setTimeout(wobble, 700);
    const loop = window.setInterval(wobble, 5000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(loop);
      running.forEach((a) => a.stop());
    };
  }, [reduce, touched, px, py]);

  const engage = () => {
    if (reduce) return;
    setTouched(true);
    setActive(true);
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    py.set(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
  };
  const reset = () => {
    setActive(false);
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div style={{ perspective: 900 }}>
      <motion.article
        ref={cardRef}
        aria-label={label}
        onPointerEnter={engage}
        onPointerDown={engage}
        onPointerMove={move}
        onPointerLeave={reset}
        onPointerCancel={reset}
        initial={reduce ? false : { opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: active ? 1.03 : 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 16 }}
        style={{ background: CARD_BG, ...(reduce ? {} : { rotateX, rotateY }) }}
        // touch-none so dragging a finger tilts the card instead of scrolling the dialog.
        className="relative touch-none select-none overflow-hidden rounded-lg border border-text-primary/15 p-7 shadow-card"
      >
        <CardDoodle />
        {!reduce && (
          <>
            <motion.div data-no-export aria-hidden className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-fast" style={{ background: sheen, opacity: active ? 0.9 : 0.35 }} />
            <motion.div data-no-export aria-hidden className="pointer-events-none absolute inset-0 transition-opacity duration-fast" style={{ background: glare, opacity: glareOpacity }} />
          </>
        )}
        <div className="relative">{children}</div>
      </motion.article>
      <AnimatePresence>
        {!reduce && !touched && (
          <motion.p
            aria-hidden
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.9 } }}
            exit={{ opacity: 0, y: -4 }}
            className="mt-5 flex items-center justify-center gap-3 text-xs text-text-secondary"
          >
            <span className="relative inline-block h-3 w-9 rounded-full bg-text-secondary/30">
              <motion.span
                className="absolute top-0 h-3 w-3 rounded-full bg-accent"
                animate={{ x: [0, 24, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              />
            </span>
            Drag the card to tilt it
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Halftone doodle layer: decorative art behind the card content.

const W = 400;
const H = 560;

/** Dots that shrink with distance from two corners, like a print halftone fading out. */
const HALFTONE_DOTS = (() => {
  const dots: { x: number; y: number; r: number }[] = [];
  const step = 11;
  const sources = [
    { x: W, y: 0, reach: 240 },
    { x: 0, y: H, reach: 280 },
  ];
  for (let row = 0, y = 0; y <= H; row++, y += step) {
    // Offset every other row so the dots sit on a diagonal grid.
    for (let x = row % 2 ? step / 2 : 0; x <= W; x += step) {
      const t = Math.max(...sources.map((s) => 1 - Math.hypot(x - s.x, y - s.y) / s.reach));
      const r = t * 4.6;
      if (r > 0.35) dots.push({ x, y, r });
    }
  }
  return dots;
})();

function starPoints(cx: number, cy: number, outer: number, inner: number, points = 5, rot = -90) {
  return Array.from({ length: points * 2 }, (_, i) => {
    const a = ((rot + (i * 180) / points) * Math.PI) / 180;
    const rad = i % 2 ? inner : outer;
    return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

/** Four-point sparkle with pinched, curved sides. */
function sparkle(cx: number, cy: number, r: number) {
  return `M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r}Z`;
}

function CardDoodle() {
  const bigStar = starPoints(338, 470, 120, 52, 5, -78);
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
      <defs>
        <pattern id="card-dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="3.5" cy="3.5" r="1.6" fill="#ffffff" />
        </pattern>
        {/* Finer, denser dots for the lettering so the word still reads. */}
        <pattern id="card-dots-fine" width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="2.25" cy="2.25" r="1.35" fill="#ffffff" />
        </pattern>
      </defs>

      {/* Corner halftone fields. */}
      <g fill="#ffffff" opacity="0.2">
        {HALFTONE_DOTS.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} />
        ))}
      </g>

      {/* Halftone "#SWAG" stamped across the middle, tilted like a sticker. */}
      <g transform="rotate(-9 200 300)" fontFamily="Anton, Impact, 'Arial Black', sans-serif" fontSize="132" textAnchor="middle" letterSpacing="2">
        <text x="200" y="345" fill="url(#card-dots-fine)" opacity="0.32">
          #SWAG
        </text>
        <text x="203" y="342" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.28">
          #SWAG
        </text>
      </g>

      {/* Big halftone star, drawn twice slightly off-register so it looks hand-inked. */}
      <polygon points={bigStar} fill="url(#card-dots)" opacity="0.3" />
      <g fill="none" stroke="#ffffff" strokeLinejoin="round" opacity="0.5">
        <polygon points={bigStar} strokeWidth="2.5" />
        <polygon points={starPoints(341, 467, 124, 50, 5, -76)} strokeWidth="1" />
      </g>

      {/* Accent purple outline star, top right behind the logo. */}
      <polygon points={starPoints(352, 70, 46, 20, 5, -100)} fill="none" stroke="#7a62e8" strokeWidth="2.5" strokeLinejoin="round" opacity="0.55" />

      {/* Sparkles. */}
      <g fill="#ffffff">
        <path d={sparkle(30, 230, 14)} opacity="0.5" />
        <path d={sparkle(250, 36, 9)} opacity="0.45" />
        <path d={sparkle(372, 300, 11)} opacity="0.4" />
        <path d={sparkle(206, 520, 8)} opacity="0.4" />
      </g>

      {/* Small filled star and a doodled heart. */}
      <polygon points={starPoints(60, 500, 22, 9, 5, -84)} fill="#ffffff" opacity="0.22" />
      <path
        d="M376 196c-6-9-21-6-20 6 1 9 12 15 20 22 8-7 19-13 20-22 1-12-14-15-20-6z"
        fill="url(#card-dots)"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinejoin="round"
        opacity="0.4"
      />

      {/* Loose scribble. */}
      <path
        d="M14 120c18-14 30 10 46-2s14-26 30-14 6 24 24 18"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.3"
      />
    </svg>
  );
}
