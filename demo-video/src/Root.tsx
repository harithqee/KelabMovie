import { Composition, Folder } from "remotion";
import { KelabDemo } from "./KelabDemo";
import {
  FamilyScene,
  IntroScene,
  MoviesScene,
  OutroScene,
  ProfileScene,
  ShareScene,
  SwipeScene,
} from "./scenes";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="KelabDemo"
        component={KelabDemo}
        durationInFrames={1266}
        fps={30}
        width={1920}
        height={1080}
      />
      <Folder name="Scenes">
        <Composition id="LogoIn" component={IntroScene} durationInFrames={90} fps={30} width={1920} height={1080} />
        <Composition id="SwipeTogether" component={SwipeScene} durationInFrames={255} fps={30} width={1920} height={1080} />
        <Composition id="SwipeWithFamily" component={FamilyScene} durationInFrames={177} fps={30} width={1920} height={1080} />
        <Composition id="Profile" component={ProfileScene} durationInFrames={285} fps={30} width={1920} height={1080} />
        <Composition id="ShareCard" component={ShareScene} durationInFrames={129} fps={30} width={1920} height={1080} />
        <Composition id="Movies100K" component={MoviesScene} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="UrlEndCard" component={OutroScene} durationInFrames={120} fps={30} width={1920} height={1080} />
      </Folder>
    </>
  );
};
