import { Composition, Folder, Still } from "remotion";
import { ChannelAvatar, ChannelBanner } from "./compositions/ChannelArt";
import { BrandTestSheet } from "./compositions/BrandTestSheet";
import { calculateShortMetadata, ShortVideo } from "./compositions/ShortVideo";
import shortFixture from "./compositions/fixtures/short-fixture.json";
import type { ShortVideoProps } from "./compositions/short/props";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Channel">
        <Still id="YouTubeBanner" component={ChannelBanner} width={2560} height={1440} />
        <Still id="YouTubeAvatar" component={ChannelAvatar} width={800} height={800} />
      </Folder>
      <Folder name="Studio">
        <Composition
          id="BrandTestSheet-dark"
          component={BrandTestSheet}
          durationInFrames={30}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ theme: "dark" as const }}
        />
        <Composition
          id="BrandTestSheet-light"
          component={BrandTestSheet}
          durationInFrames={30}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ theme: "light" as const }}
        />
      </Folder>
      <Composition
        id="ShortVideo"
        component={ShortVideo}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={shortFixture as ShortVideoProps}
        calculateMetadata={calculateShortMetadata}
      />
    </>
  );
};
