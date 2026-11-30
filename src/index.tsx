import React from "react";
import { Composition, registerRoot } from "remotion";
import { MASTER_VIDEO } from "@winplaybox/video-core/core";
import { OddOrbitComposition, OddOrbitSchema, ODD_ORBIT_DEMO, oddOrbitDuration, type OddOrbit } from "@winplaybox/style-neon-arcade";

const Root: React.FC = () => (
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
);
registerRoot(Root);
