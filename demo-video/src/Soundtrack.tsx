import { Audio } from "@remotion/media";
import {
  getStaticFiles,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Free sound effects that Remotion hosts for use in videos.
const SFX = {
  click: "https://remotion.media/mouse-click.wav",
  whip: "https://remotion.media/whip.wav",
  whoosh: "https://remotion.media/whoosh.wav",
  ding: "https://remotion.media/ding.wav",
  notify: "https://remotion.media/snapchat-notification.wav",
  shutter: "https://remotion.media/shutter-modern.wav",
  toggle: "https://remotion.media/switch.wav",
};

// Where each scene starts in KelabDemo: each start = previous start + previous duration - 15 (transition).
// Keep in step with the durations in KelabDemo.tsx.
const S = {
  intro: 0,
  swipe: 75,
  family: 315,
  profile: 477,
  share: 747,
  movies: 861,
  outro: 1146,
};

// Times below are seconds into the scene, read off the recordings (sped-up clips already divided by their rate).
export const SoundEffects: React.FC = () => {
  const { fps } = useVideoConfig();
  const at = (scene: number, seconds: number) => scene + Math.round(seconds * fps);
  return (
    <>
      {/* Scene changes */}
      <Audio name="Logo whoosh" from={at(S.intro, 0)} src={SFX.whoosh} volume={0.45} />
      <Audio name="To swipe" from={at(S.swipe, 0)} src={SFX.whoosh} volume={0.3} />
      <Audio name="To family" from={at(S.family, 0)} src={SFX.whoosh} volume={0.3} />
      <Audio name="To profile" from={at(S.profile, 0)} src={SFX.whoosh} volume={0.3} />
      <Audio name="To share" from={at(S.share, 0)} src={SFX.whoosh} volume={0.3} />
      <Audio name="To movies" from={at(S.movies, 0)} src={SFX.whoosh} volume={0.3} />
      <Audio name="To end card" from={at(S.outro, 0)} src={SFX.whoosh} volume={0.3} />

      {/* Swipe together (clip at 1x) */}
      <Audio name="Swipe left" from={at(S.swipe, 1.6)} src={SFX.whip} volume={0.5} />
      <Audio name="Swipe right" from={at(S.swipe, 4.4)} src={SFX.whip} volume={0.5} />
      <Audio name="It's a match" from={at(S.swipe, 6)} src={SFX.ding} volume={0.6} />

      {/* Swipe with family (clip at 1x) */}
      <Audio name="Tap group name" from={at(S.family, 0.9)} src={SFX.click} volume={0.7} />
      <Audio name="Tap create" from={at(S.family, 2.9)} src={SFX.click} volume={0.7} />
      <Audio name="Group created" from={at(S.family, 3.3)} src={SFX.notify} volume={0.5} />

      {/* Profile (clip at 1.6x) */}
      <Audio name="Tap edit profile" from={at(S.profile, 0.47)} src={SFX.click} volume={0.7} />
      <Audio name="Tap caption" from={at(S.profile, 1.4)} src={SFX.click} volume={0.7} />
      <Audio name="Tap add favourite" from={at(S.profile, 3.69)} src={SFX.click} volume={0.7} />
      <Audio name="Tap film search" from={at(S.profile, 4.2)} src={SFX.click} volume={0.7} />
      <Audio name="Pick La La Land" from={at(S.profile, 6.56)} src={SFX.toggle} volume={0.6} />
      <Audio name="Tap save" from={at(S.profile, 8.25)} src={SFX.click} volume={0.7} />
      <Audio name="Profile saved" from={at(S.profile, 8.4)} src={SFX.notify} volume={0.45} />

      {/* Share card (clip at 1x) */}
      <Audio name="Tap share profile" from={at(S.share, 1)} src={SFX.click} volume={0.7} />
      <Audio name="Card made" from={at(S.share, 1.3)} src={SFX.shutter} volume={0.5} />

      {/* 100K+ movies (clip at 1.6x) */}
      <Audio name="Tap search" from={at(S.movies, 0.47)} src={SFX.click} volume={0.7} />
      <Audio name="Open Dune" from={at(S.movies, 3.62)} src={SFX.click} volume={0.7} />
      <Audio name="Tap write a review" from={at(S.movies, 4.69)} src={SFX.click} volume={0.7} />
      <Audio name="Five stars" from={at(S.movies, 5.5)} src={SFX.toggle} volume={0.6} />
      <Audio name="Tap review box" from={at(S.movies, 5.8)} src={SFX.click} volume={0.7} />
      <Audio name="Tap post" from={at(S.movies, 8.5)} src={SFX.click} volume={0.7} />
      <Audio name="Review posted" from={at(S.movies, 8.75)} src={SFX.ding} volume={0.5} />

      {/* End card */}
      <Audio name="URL pops" from={at(S.outro, 26 / 30)} src={SFX.ding} volume={0.5} />
    </>
  );
};

// Backing track: Nicole Kidman - "ADÉLA" (instrumental with backing vocals), supplied by the user as public/music.wav.
// It starts 11.35s into the song so the beat drop (13.85s) lands at 2.5s, as the swipe scene comes in.
// Without the file, the video renders without music.
export const Music: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  if (!getStaticFiles().some((f) => f.name === "music.wav")) return null;
  return (
    <Audio
      name="Backing track"
      src={staticFile("music.wav")}
      trimBefore={Math.round(11.35 * fps)}
      volume={interpolate(
        frame,
        [0, 0.5 * fps, durationInFrames - 2 * fps, durationInFrames - 1],
        [0, 0.3, 0.3, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      )}
    />
  );
};
