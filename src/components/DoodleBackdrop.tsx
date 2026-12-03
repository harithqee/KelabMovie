import chair from '../assets/doodles/chair.png';
import cinema from '../assets/doodles/cinema.png';
import clapper from '../assets/doodles/clapper.png';
import megaphone from '../assets/doodles/megaphone.png';
import popcorn from '../assets/doodles/popcorn.png';
import projector from '../assets/doodles/projector.png';
import reel from '../assets/doodles/reel.png';
import spotlight from '../assets/doodles/spotlight.png';

interface Doodle {
  src: string;
  /** Position of the doodle's centre, in % of the viewport. */
  x: number;
  y: number;
  /** Rotation in degrees. */
  r: number;
  /** Size relative to the base doodle width. */
  s?: number;
  /** Only shown from the md breakpoint up. */
  desktopOnly?: boolean;
}

const DOODLES: Doodle[] = [
  { src: spotlight, x: 9, y: 22, r: -14 },
  { src: chair, x: 90, y: 18, r: 9 },
  { src: cinema, x: 50, y: 9, r: -4, s: 0.8, desktopOnly: true },
  { src: popcorn, x: 7, y: 52, r: 8 },
  { src: megaphone, x: 93, y: 50, r: -12 },
  { src: reel, x: 11, y: 84, r: 13 },
  { src: clapper, x: 88, y: 83, r: -9 },
  { src: projector, x: 50, y: 95, r: 5, s: 0.75 },
  { src: clapper, x: 27, y: 33, r: 16, s: 0.55, desktopOnly: true },
  { src: reel, x: 73, y: 31, r: -18, s: 0.55, desktopOnly: true },
  { src: popcorn, x: 27, y: 72, r: -10, s: 0.5, desktopOnly: true },
  { src: chair, x: 73, y: 69, r: 12, s: 0.5, desktopOnly: true },
];

/** Halftone film props scattered behind every page (except login) like doodles in a notebook margin. Purely decorative. */
export function DoodleBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 select-none overflow-hidden opacity-[0.16]">
      {DOODLES.map((d, i) => (
        <img
          key={i}
          src={d.src}
          alt=""
          draggable={false}
          className={`doodle absolute h-auto ${d.desktopOnly ? 'hidden md:block' : ''}`}
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `calc(clamp(96px, 15vw, 210px) * ${d.s ?? 1})`,
            ['--r' as string]: `${d.r}deg`,
            animationDelay: `${-i * 0.7}s`,
          }}
        />
      ))}
    </div>
  );
}
