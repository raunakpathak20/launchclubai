import React, { useId } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { linearTiming, type TransitionPresentation, type TransitionPresentationComponentProps } from "@remotion/transitions";
import { EASE } from "./motion";
import { TRANSITION_FRAMES, type TransitionType } from "./types";

type P = { kind: TransitionType; color: string };

/**
 * Editorial transitions. No light leaks, no glitches, no spinning cubes:
 *  - push: both frames travel together with shutter-style directional blur
 *  - zoom: outgoing frame punches in, incoming settles from slightly large
 *  - wipe: a hard-edged colour band crosses, revealing the next scene with parallax
 *  - fade: short dissolve
 */
const Presentation: React.FC<TransitionPresentationComponentProps<P>> = ({ children, presentationDirection, presentationProgress, passedProps }) => {
  const { width } = useVideoConfig();
  const id = useId().replace(/:/g, "");
  const p = presentationProgress;
  const entering = presentationDirection === "entering";
  const { kind, color } = passedProps;

  if (kind === "push") {
    const e = EASE.quintInOut(p);
    const x = entering ? (1 - e) * width : -e * width;
    const blur = Math.sin(Math.PI * p) ** 2 * 26;
    return (
      <AbsoluteFill style={{ transform: `translateX(${x}px)` }}>
        <svg width="0" height="0" style={{ position: "absolute" }}>
          <filter id={`push-${id}`} x="-5%" y="0" width="110%" height="100%">
            <feGaussianBlur stdDeviation={`${blur.toFixed(2)} 0`} />
          </filter>
        </svg>
        <AbsoluteFill style={{ filter: blur > 0.5 ? `url(#push-${id})` : undefined }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    );
  }

  if (kind === "zoom") {
    const e = EASE.quintInOut(p);
    if (!entering) {
      const s = 1 + e * 0.9;
      const o = 1 - Math.max(0, (p - 0.45) / 0.55);
      return <AbsoluteFill style={{ transform: `scale(${s})`, opacity: o, filter: `blur(${(e * 10).toFixed(2)}px)` }}>{children}</AbsoluteFill>;
    }
    const s = 1.25 - 0.25 * EASE.expoOut(p);
    const o = Math.min(1, Math.max(0, (p - 0.35) / 0.4));
    return <AbsoluteFill style={{ transform: `scale(${s})`, opacity: o, filter: `blur(${((1 - p) * 8).toFixed(2)}px)` }}>{children}</AbsoluteFill>;
  }

  if (kind === "wipe") {
    // band leads, scene follows 22% behind it
    const lead = EASE.quintInOut(Math.min(1, p * 1.25));
    const follow = EASE.quintInOut(Math.max(0, (p - 0.2) / 0.8));
    if (!entering) {
      return <AbsoluteFill style={{ transform: `translateX(${-follow * width * 0.22}px)` }}>{children}</AbsoluteFill>;
    }
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ background: color, clipPath: `inset(0 0 0 ${(1 - lead) * 100}%)` }} />
        <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${(1 - follow) * 100}%)` }}>
          <AbsoluteFill style={{ transform: `translateX(${(1 - follow) * width * 0.18}px)` }}>{children}</AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // fade
  return <AbsoluteFill style={{ opacity: entering ? EASE.cubicInOut(p) : 1 }}>{children}</AbsoluteFill>;
};

export const makeTransition = (kind: TransitionType, color: string): { presentation: TransitionPresentation<P>; timing: ReturnType<typeof linearTiming> } => ({
  presentation: { component: Presentation, props: { kind, color } },
  timing: linearTiming({ durationInFrames: TRANSITION_FRAMES[kind] }),
});
