import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { colors, poppins } from "./theme";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

// Rises and fades in after `delay` frames.
export const Rise: React.FC<{
  readonly delay?: number;
  readonly distance?: number;
  readonly style?: React.CSSProperties;
  readonly children: React.ReactNode;
}> = ({ delay = 0, distance = 40, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 200 } });
  return (
    <div
      style={{
        opacity: p,
        translate: `0px ${(1 - p) * distance}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// Springs from small to full size after `delay` frames, with a little overshoot.
export const Pop: React.FC<{
  readonly delay?: number;
  readonly style?: React.CSSProperties;
  readonly children: React.ReactNode;
}> = ({ delay = 0, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({
    frame: frame - delay,
    fps,
    config: { damping: 12, stiffness: 140 },
  });
  return (
    <div
      style={{
        opacity: interpolate(frame - delay, [0, 6], [0, 1], clamp),
        scale: String(p),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// Slow drift, used for doodles and devices so nothing sits perfectly still.
export const Float: React.FC<{
  readonly amount?: number;
  readonly speed?: number;
  readonly phase?: number;
  readonly style?: React.CSSProperties;
  readonly children: React.ReactNode;
}> = ({ amount = 10, speed = 1, phase = 0, style, children }) => {
  const frame = useCurrentFrame();
  const t = (frame / 30) * speed + phase;
  return (
    <div
      style={{
        translate: `${Math.cos(t * 0.7) * amount * 0.5}px ${Math.sin(t) * amount}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

type DoodleSpot = {
  readonly file: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly rotate: number;
};

const doodleSpots: DoodleSpot[] = [
  { file: "projector", left: -60, top: -40, width: 380, rotate: -12 },
  { file: "clapper", left: 1580, top: -60, width: 380, rotate: 14 },
  { file: "popcorn", left: -40, top: 640, width: 360, rotate: 8 },
  { file: "chair", left: 1640, top: 560, width: 300, rotate: -10 },
  { file: "reel", left: 760, top: 860, width: 320, rotate: 6 },
  { file: "megaphone", left: 900, top: -120, width: 300, rotate: -18 },
];

// Halftone cinema doodles around the edges. The PNGs are white halftone dots on
// transparency: kept white on dark scenes, turned black (brightness 0) on light ones.
export const Doodles: React.FC<{ readonly dark?: boolean }> = ({ dark }) => {
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {doodleSpots.map((d, i) => (
        <Float
          key={d.file}
          amount={8}
          speed={0.6}
          phase={i * 1.3}
          style={{ position: "absolute", left: d.left, top: d.top }}
        >
          <Img
            src={staticFile(`doodles/${d.file}.png`)}
            style={{
              width: d.width,
              rotate: `${d.rotate}deg`,
              opacity: dark ? 0.32 : 0.2,
              filter: dark ? undefined : "brightness(0)",
            }}
          />
        </Float>
      ))}
    </AbsoluteFill>
  );
};

export const Eyebrow: React.FC<{ readonly children: React.ReactNode }> = ({
  children,
}) => (
  <div
    style={{
      display: "inline-block",
      fontFamily: poppins,
      fontWeight: 700,
      fontSize: 34,
      color: colors.purple,
      background: colors.purpleSoft,
      padding: "12px 30px",
      borderRadius: 999,
    }}
  >
    {children}
  </div>
);

export const Headline: React.FC<{
  readonly top: string;
  readonly bottom: string;
  readonly dark?: boolean;
}> = ({ top, bottom, dark }) => (
  <div
    style={{
      fontFamily: poppins,
      fontWeight: 800,
      fontSize: 96,
      whiteSpace: "nowrap",
      lineHeight: 1.04,
      letterSpacing: -3,
      color: dark ? colors.white : colors.ink,
    }}
  >
    <div>{top}</div>
    <div style={{ color: colors.purple }}>{bottom}</div>
  </div>
);

export const Body: React.FC<{
  readonly children: React.ReactNode;
  readonly dark?: boolean;
}> = ({ children, dark }) => (
  <div
    style={{
      fontFamily: poppins,
      fontWeight: 400,
      fontSize: 44,
      lineHeight: 1.4,
      color: dark ? colors.mutedOnDark : colors.muted,
      maxWidth: 820,
    }}
  >
    {children}
  </div>
);

const chipIcons: Record<string, string> = {
  star: "M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z",
  share: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6",
  people:
    "M9 11a4 4 0 100-8 4 4 0 000 8zM17 11a3 3 0 100-6M2 21c0-4 3-6 7-6s7 2 7 6M17 15c3 0 5 2 5 5",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2",
  plus: "M12 5v14M5 12h14",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
};

export const Chip: React.FC<{
  readonly icon: keyof typeof chipIcons;
  readonly label: string;
}> = ({ icon, label }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 18,
      padding: "14px 32px 14px 14px",
      borderRadius: 999,
      background: colors.white,
      boxShadow: "0 10px 30px rgba(23, 23, 23, 0.10)",
      border: "2px solid #eceaf6",
      fontFamily: poppins,
      fontWeight: 700,
      fontSize: 38,
      color: colors.ink,
    }}
  >
    <div
      style={{
        width: 62,
        height: 62,
        borderRadius: 999,
        background: colors.purple,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg
        width={32}
        height={32}
        viewBox="0 0 24 24"
        fill={icon === "star" ? colors.white : "none"}
        stroke={colors.white}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={chipIcons[icon]} />
      </svg>
    </div>
    {label}
  </div>
);

export const UrlPill: React.FC<{ readonly onPurple?: boolean }> = ({
  onPurple,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 24,
      padding: "18px 44px 18px 18px",
      borderRadius: 999,
      background: onPurple ? colors.white : colors.ink,
      fontFamily: poppins,
      fontWeight: 700,
      fontSize: 52,
      color: onPurple ? colors.ink : colors.white,
    }}
  >
    <div
      style={{
        width: 82,
        height: 82,
        borderRadius: 999,
        background: colors.purple,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg
        width={40}
        height={40}
        viewBox="0 0 24 24"
        fill="none"
        stroke={colors.white}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </div>
    kelabmovie.web.app
  </div>
);

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export { clamp };
