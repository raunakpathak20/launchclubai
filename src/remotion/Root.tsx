import React from "react";
import { Composition } from "remotion";
import { LaunchVideo } from "./LaunchVideo";
import { DIMENSIONS, FPS, VideoSpecSchema, totalDuration, type VideoSpec } from "./types";
import { DEMOS } from "./demos";
import { customShotInfo } from "./shots";
import { Carousel } from "./carousel/Carousel";
import { CAROUSEL_SIZES, CarouselSpecSchema, SLIDE_STRIDE, type CarouselSpec } from "./carousel/spec";

const Blank: React.FC = () => null;

export const RemotionRoot: React.FC = () => (
  <>
    {/* Not a video: the agent reads the custom shots' lengths and stages from its props. */}
    <Composition
      id="ShotInfo"
      component={Blank}
      defaultProps={{ shots: {} as Record<string, unknown> }}
      fps={FPS}
      width={16}
      height={16}
      durationInFrames={1}
      calculateMetadata={() => ({ props: { shots: customShotInfo() } })}
    />
    <Composition
      id="Carousel"
      component={Carousel}
      schema={CarouselSpecSchema}
      defaultProps={{ brand: DEMOS[0].spec.brand, size: "4:5", style: "clean", rail: true, slides: [{ type: "cover", headline: "Carousel" }] } as CarouselSpec}
      fps={FPS}
      width={1080}
      height={1350}
      durationInFrames={1}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, props.slides.length) * SLIDE_STRIDE, ...CAROUSEL_SIZES[props.size] })}
    />
    <Composition
      id="LaunchVideo"
      component={LaunchVideo}
      schema={VideoSpecSchema}
      defaultProps={DEMOS[0].spec}
      fps={FPS}
      width={1920}
      height={1080}
      durationInFrames={300}
      calculateMetadata={({ props }) => {
        const spec = props as VideoSpec;
        return { durationInFrames: Math.max(30, totalDuration(spec)), ...DIMENSIONS[spec.aspect] };
      }}
    />
  </>
);
