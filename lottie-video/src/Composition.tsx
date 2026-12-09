import { Lottie, LottieAnimationData } from "@remotion/lottie";
import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Composition,
  Easing,
  Interactive,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const MyComposition = () => {
  return (
    <Composition
      id="LottieSuccess"
      component={LottieSuccess}
      durationInFrames={90}
      fps={30}
      width={1280}
      height={720}
    />
  );
};

export const LottieSuccess: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [handle] = useState(() => delayRender("Loading Lottie animation"));
  const [animationData, setAnimationData] =
    useState<LottieAnimationData | null>(null);

  useEffect(() => {
    fetch(staticFile("success.json"))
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
      style={{
        background: "radial-gradient(circle at 50% 40%, #1e293b, #020617)",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Inter, Helvetica, Arial, sans-serif",
      }}
    >
      {animationData ? (
        <Lottie
          animationData={animationData}
          style={{ width: 440, height: 440, marginTop: -90 }}
        />
      ) : null}
      <Interactive.Div
        name="Title"
        style={{
          position: "absolute",
          bottom: 110,
          color: "white",
          fontSize: 84,
          fontWeight: 800,
          opacity: interpolate(frame, [0.9 * fps, 1.5 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          translate: interpolate(frame, [0.9 * fps, 1.5 * fps], ["0px 40px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        İşlem Başarılı!
      </Interactive.Div>
    </AbsoluteFill>
  );
};
