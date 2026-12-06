import { Composition, Folder } from "remotion";
import { BrandTestSheet } from "./compositions/BrandTestSheet";
import { calculateShortMetadata, ShortVideo } from "./compositions/ShortVideo";
import shortFixture from "./compositions/fixtures/short-fixture.json";
import type { ShortVideoProps } from "./compositions/short/props";

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
