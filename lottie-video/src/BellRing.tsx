import { Lottie, LottieAnimationData } from "@remotion/lottie";
import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
} from "remotion";

export const BellRing: React.FC = () => {
  const [handle] = useState(() => delayRender("Loading bell Lottie"));
  const [animationData, setAnimationData] =
    useState<LottieAnimationData | null>(null);

  useEffect(() => {
    fetch(staticFile("bell-ring.json"))
      .then((res) => res.json())
      .then((json) => {
        setAnimationData(json);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle]);

  return (
    <AbsoluteFill
      name="Scene"
      style={{ backgroundColor: "#F5F5F7", justifyContent: "center", alignItems: "center" }}
    >
      {animationData ? (
        <Lottie animationData={animationData} loop style={{ width: 640, height: 640 }} />
      ) : null}
    </AbsoluteFill>
  );
};
