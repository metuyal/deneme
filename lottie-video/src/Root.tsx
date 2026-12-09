import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { BellRing } from "./BellRing";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BellRing"
        component={BellRing}
        durationInFrames={300}
        fps={60}
        width={1080}
        height={1080}
      />
      <MyComposition />
    </>
  );
};
