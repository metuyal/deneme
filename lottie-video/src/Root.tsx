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
      {/* Icon only, transparent, one 2.5s loop at 50fps for GIF export */}
      <Composition
        id="BellRingIcon"
        component={BellRing}
        defaultProps={{ iconOnly: true }}
        durationInFrames={125}
        fps={50}
        width={512}
        height={512}
      />
      <Composition
        id="GiftBox"
        component={BellRing}
        defaultProps={{ src: "gift-box.json", background: "#FFFFFF" }}
        durationInFrames={150}
        fps={60}
        width={1080}
        height={1080}
      />
      <Composition
        id="GiftBoxIcon"
        component={BellRing}
        defaultProps={{ src: "gift-box.json", iconOnly: true }}
        durationInFrames={125}
        fps={50}
        width={512}
        height={512}
      />
      <MyComposition />
    </>
  );
};
