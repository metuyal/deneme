import { Lottie, LottieAnimationData } from "@remotion/lottie";
import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
} from "remotion";

export const BellRing: React.FC<{ iconOnly?: boolean; src?: string; background?: string }> = ({
  iconOnly,
  src = "bell-ring.json",
  background = "#F5F5F7",
}) => {
  const [handle] = useState(() => delayRender("Loading Lottie"));
  const [animationData, setAnimationData] =
    useState<LottieAnimationData | null>(null);

  useEffect(() => {
    fetch(staticFile(src))
      .then((res) => res.json())
      .then((json) => {
        setAnimationData(json);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle, src]);

  return (
    <AbsoluteFill
      name="Scene"
      style={{
        backgroundColor: iconOnly ? undefined : background,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {animationData ? (
        <Lottie animationData={animationData} loop style={iconOnly ? { width: "100%", height: "100%" } : { width: 640, height: 640 }} />
      ) : null}
    </AbsoluteFill>
  );
};
