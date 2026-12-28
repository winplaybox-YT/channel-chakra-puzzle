import React from "react";
import { Composition, registerRoot } from "remotion";
import { MASTER_VIDEO } from "@winplaybox/video-core/core";
import {
  MarathonComposition, marathonDuration, marathonForEpisode, OddOrbitComposition, OddOrbitSchema, ODD_ORBIT_DEMO, oddOrbitDuration,
  type Marathon, type OddOrbit,
} from "@winplaybox/style-neon-arcade";

const Root: React.FC = () => (
  <>
  <Composition
    id="ChakraPuzzle"
    component={OddOrbitComposition}
    schema={OddOrbitSchema}
    width={MASTER_VIDEO.width}
    height={MASTER_VIDEO.height}
    fps={MASTER_VIDEO.fps}
    durationInFrames={oddOrbitDuration(ODD_ORBIT_DEMO)}
    defaultProps={ODD_ORBIT_DEMO}
    calculateMetadata={({ props }) => ({ durationInFrames: oddOrbitDuration(props as OddOrbit) })}
  />
  <Composition
    id="ChakraMarathon"
    component={MarathonComposition as unknown as React.FC<Record<string, unknown>>}
    width={1920}
    height={1080}
    fps={MASTER_VIDEO.fps}
    durationInFrames={marathonDuration(marathonForEpisode(1))}
    defaultProps={marathonForEpisode(1) as unknown as Record<string, unknown>}
    calculateMetadata={({ props }) => ({ durationInFrames: marathonDuration(props as unknown as Marathon) })}
  />
  </>
);
registerRoot(Root);
