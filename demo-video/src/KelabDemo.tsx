import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { useVideoConfig } from "remotion";
import {
  FamilyScene,
  IntroScene,
  MoviesScene,
  OutroScene,
  ProfileScene,
  ShareScene,
  SwipeScene,
} from "./scenes";
import { Music, SoundEffects } from "./Soundtrack";

// 7 scenes (1356 frames), 6 transitions of 15 frames: 1356 - 90 = 1266 frames (42.2s at 30fps).
// Changing a duration shifts later scenes: update the scene starts in Soundtrack.tsx too.
// Recording scenes must not outlast their clip (length / playbackRate), or the screen goes blank.
export const KelabDemo: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Logo in" durationInFrames={3 * fps}>
          <IntroScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Swipe together"
          durationInFrames={8.5 * fps}
        >
          <SwipeScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Swipe with family"
          durationInFrames={5.9 * fps}
        >
          <FamilyScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Profile" durationInFrames={9.5 * fps}>
          <ProfileScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Share card"
          durationInFrames={4.3 * fps}
        >
          <ShareScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="100K+ movies"
          durationInFrames={10 * fps}
        >
          <MoviesScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="URL end card"
          durationInFrames={4 * fps}
        >
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <SoundEffects />
      <Music />
    </>
  );
};
