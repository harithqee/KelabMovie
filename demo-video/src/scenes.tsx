import type React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  Body,
  Chip,
  clamp,
  Doodles,
  Eyebrow,
  Headline,
  Pop,
  Rise,
  UrlPill,
} from "./parts";
import { Laptop, Phone } from "./devices";
import { colors, poppins } from "./theme";

const LIGHT_BG = "radial-gradient(circle at 70% 50%, #ffffff 0%, #f4f2fb 70%)";
const DARK_BG = "radial-gradient(circle at 70% 45%, #1c1830 0%, #000000 65%)";

const TextColumn: React.FC<{ readonly children: React.ReactNode }> = ({
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: 130,
      top: 0,
      bottom: 0,
      width: 900,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 36,
    }}
  >
    {children}
  </div>
);

/* 1. Logo in */
export const IntroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame, fps, config: { damping: 11, stiffness: 120 } });
  return (
    <AbsoluteFill style={{ background: DARK_BG }}>
      <Doodles dark />
      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "center", gap: 10 }}
      >
        <Img
          src={staticFile("brand/logo-on-dark.png")}
          style={{
            width: 900,
            scale: String(logo),
            rotate: `${interpolate(logo, [0, 1], [-8, 0])}deg`,
          }}
        />
        <Rise delay={28}>
          <div
            style={{
              fontFamily: poppins,
              fontWeight: 800,
              fontSize: 76,
              letterSpacing: -2,
              color: colors.white,
            }}
          >
            Swipe together.{" "}
            <span style={{ color: colors.purple }}>Watch together.</span>
          </div>
        </Rise>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* 2. Swipe together: real recording. Alex skips one film, then likes the one Sam and Jordan liked -> It's a match! */
export const SwipeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: DARK_BG }}>
      <Doodles dark />
      <TextColumn>
        <Rise delay={6}>
          <Headline top="Swipe together." bottom="Watch together." dark />
        </Rise>
        <Rise delay={16}>
          <Body dark>
            Your group swipes. When everyone likes the same film, Kelab Movie
            calls the match.
          </Body>
        </Rise>
      </TextColumn>
      <DeviceIn enter={enter} left={1160}>
        <Phone clip="swipe-match" />
      </DeviceIn>
      <Callout from={1.4 * fps} until={3 * fps} left={850} top={300}>
        <Img src={staticFile("stickers/skip.png")} style={{ width: 400 }} />
      </Callout>
      <Callout from={4.4 * fps} until={5.9 * fps} left={1500} top={380}>
        <Img src={staticFile("stickers/like.png")} style={{ width: 400 }} />
      </Callout>
      <Callout from={6 * fps} left={860} top={740}>
        <Img src={staticFile("stickers/match.png")} style={{ width: 480 }} />
      </Callout>
    </AbsoluteFill>
  );
};

/* 3. Swipe with family: real recording of creating a group and getting its invite code */
export const FamilyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: LIGHT_BG }}>
      <Doodles />
      <TextColumn>
        <Rise delay={4}>
          <Eyebrow>Swipe with family</Eyebrow>
        </Rise>
        <Rise delay={10}>
          <Headline top="Make a group." bottom="Swipe as one." />
        </Rise>
        <Rise delay={18}>
          <Body>
            Name your group and share the 6-letter code. Everyone swipes the
            same deck.
          </Body>
        </Rise>
      </TextColumn>
      <DeviceIn enter={enter} left={1240}>
        <Phone clip="family-group" />
      </DeviceIn>
      <Callout from={0.6 * fps} left={1040} top={250}>
        <Chip icon="plus" label="Name it" />
      </Callout>
      <Callout from={3.1 * fps} left={1000} top={800}>
        <Chip icon="people" label="Share the code" />
      </Callout>
    </AbsoluteFill>
  );
};

/* 4. Profile: real recording of writing a caption, pinning a favourite and saving */
export const ProfileScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: LIGHT_BG }}>
      <Doodles />
      <TextColumn>
        <Rise delay={4}>
          <Eyebrow>Your Kelab profile</Eyebrow>
        </Rise>
        <Rise delay={10}>
          <Headline top="Show off your" bottom="movie taste." />
        </Rise>
        <Rise delay={18}>
          <Body>
            Write a caption, pin your top 4 films, and find who watches like
            you.
          </Body>
        </Rise>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <Pop delay={1.4 * fps}>
            <Chip icon="plus" label="Caption" />
          </Pop>
          <Pop delay={6.9 * fps}>
            <Chip icon="star" label="Top 4 films" />
          </Pop>
          <Pop delay={8.4 * fps}>
            <Chip icon="people" label="Movie twin" />
          </Pop>
        </div>
      </TextColumn>
      <DeviceIn enter={enter} left={1240}>
        <Phone clip="profile-edit" playbackRate={1.6} />
      </DeviceIn>
    </AbsoluteFill>
  );
};

/* 5. Share card: real recording of opening the share card with its QR code */
export const ShareScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: LIGHT_BG }}>
      <Doodles />
      <TextColumn>
        <Rise delay={4}>
          <Eyebrow>Share your card</Eyebrow>
        </Rise>
        <Rise delay={10}>
          <Headline top="Your taste," bottom="on one card." />
        </Rise>
        <Rise delay={18}>
          <Body>
            One tap makes your card. Friends scan the QR code to see your
            favourite films.
          </Body>
        </Rise>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          <Pop delay={1.4 * fps}>
            <Chip icon="qr" label="Scan-to-view QR" />
          </Pop>
          <Pop delay={1.8 * fps}>
            <Chip icon="star" label="Top 4 films" />
          </Pop>
          <Pop delay={2.2 * fps}>
            <Chip icon="share" label="Post anywhere" />
          </Pop>
        </div>
      </TextColumn>
      <DeviceIn enter={enter} left={1240}>
        <Phone clip="share-card" />
      </DeviceIn>
    </AbsoluteFill>
  );
};

/* 6. 100K+ movies: real desktop recording of searching, rating and posting a review */
export const MoviesScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 4, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: LIGHT_BG }}>
      <Doodles />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 0,
          bottom: 0,
          width: 640,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 30,
        }}
      >
        <Pop delay={2} style={{ transformOrigin: "left center" }}>
          <Img src={staticFile("brand/100k.png")} style={{ width: 520 }} />
        </Pop>
        <Rise delay={14}>
          <div
            style={{
              fontFamily: poppins,
              fontWeight: 800,
              fontSize: 66,
              lineHeight: 1.08,
              whiteSpace: "nowrap",
              letterSpacing: -2,
              color: colors.ink,
            }}
          >
            movies to search,
            <br />
            rate & review.
          </div>
        </Rise>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <Pop delay={0.6 * fps}>
            <Chip icon="search" label="Search" />
          </Pop>
          <Pop delay={5.5 * fps}>
            <Chip icon="star" label="Rate" />
          </Pop>
          <Pop delay={8.7 * fps}>
            <Chip icon="eye" label="Review" />
          </Pop>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 660,
          top: 200,
          opacity: enter,
          translate: `${(1 - enter) * 600}px 0px`,
        }}
      >
        <Laptop clip="review-desktop" playbackRate={1.6} />
      </div>
    </AbsoluteFill>
  );
};

/* Device entrance: rises in with a slight tilt that settles. */
const DeviceIn: React.FC<{
  readonly enter: number;
  readonly left: number;
  readonly children: React.ReactNode;
}> = ({ enter, left, children }) => (
  <div
    style={{
      position: "absolute",
      left,
      top: 70,
      opacity: enter,
      translate: `0px ${(1 - enter) * 500}px`,
      rotate: `${(1 - enter) * 8}deg`,
    }}
  >
    {children}
  </div>
);

/* A sticker or chip that pops in at `from` and, optionally, fades out at `until`. */
const Callout: React.FC<{
  readonly from: number;
  readonly until?: number;
  readonly left: number;
  readonly top: number;
  readonly children: React.ReactNode;
}> = ({ from, until, left, top, children }) => {
  const frame = useCurrentFrame();
  return (
    <Pop delay={from} style={{ position: "absolute", left, top, zIndex: 5 }}>
      <div
        style={{
          opacity:
            until === undefined
              ? 1
              : interpolate(frame, [until, until + 8], [1, 0], clamp),
        }}
      >
        {children}
      </div>
    </Pop>
  );
};

/* 7. URL end card */
export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame, fps, config: { damping: 12, stiffness: 120 } });
  return (
    <AbsoluteFill style={{ background: DARK_BG }}>
      <Doodles dark />
      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
      >
        <Img
          src={staticFile("brand/logo-on-dark.png")}
          style={{ width: 640, scale: String(logo) }}
        />
        <Rise delay={14}>
          <div
            style={{
              fontFamily: poppins,
              fontWeight: 800,
              fontSize: 64,
              letterSpacing: -1.5,
              color: colors.white,
              textAlign: "center",
            }}
          >
            Find the film everyone wants to watch.
          </div>
        </Rise>
        <Pop delay={26}>
          <UrlPill onPurple />
        </Pop>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
