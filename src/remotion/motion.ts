import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

/** Easing curves used by top motion designers. */
export const EASE = {
  /** Fast start, long soft landing — the default "premium UI" curve. */
  expoOut: Easing.bezier(0.16, 1, 0.3, 1),
  quintOut: Easing.bezier(0.22, 1, 0.36, 1),
  /** Symmetric, punchy in-out for camera moves and transitions. */
  quintInOut: Easing.bezier(0.83, 0, 0.17, 1),
  cubicInOut: Easing.bezier(0.65, 0, 0.35, 1),
  backOut: Easing.bezier(0.34, 1.56, 0.64, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  quintIn: Easing.bezier(0.64, 0, 0.78, 0),
  cubicOut: Easing.bezier(0.33, 1, 0.68, 1),
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Clamped interpolate with easing. */
export const tween = (
  frame: number,
  range: [number, number],
  out: [number, number],
  easing: (t: number) => number = EASE.expoOut,
) => interpolate(frame, range, out, { ...clamp, easing });

export const SPRINGS = {
  smooth: { damping: 200, mass: 1, stiffness: 100 },
  snappy: { damping: 20, mass: 0.6, stiffness: 180 },
  bouncy: { damping: 11, mass: 0.7, stiffness: 140 },
  heavy: { damping: 26, mass: 1.4, stiffness: 120 },
};

export const useSpring = (delay = 0, config = SPRINGS.smooth, durationInFrames?: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config, durationInFrames });
};

/** Layout helpers so every scene adapts to 16:9, 9:16, 1:1 and 4:5. */
export const useLayout = () => {
  const { width, height } = useVideoConfig();
  // 4:5 (1080x1350) shares the square layouts: it is a feed format, not a full-screen one.
  const portrait = height > width * 1.4;
  const square = !portrait && height >= width * 0.98;
  const u = Math.min(width, height) / 1080; // 1 design unit
  return { width, height, portrait, square, u, landscape: !portrait && !square };
};

/** Parse "98%", "$2.4M", "10x" into number + affixes for counting animations. */
export const parseValue = (raw: string) => {
  const m = raw.match(/^([^0-9\-]*)(-?[0-9][0-9,]*\.?[0-9]*)(.*)$/);
  if (!m) return { prefix: "", num: 0, suffix: raw, decimals: 0, valid: false };
  const numStr = m[2].replace(/,/g, "");
  const decimals = numStr.includes(".") ? numStr.split(".")[1].length : 0;
  return { prefix: m[1], num: parseFloat(numStr), suffix: m[3], decimals, valid: true };
};

/** Deterministic pseudo-random in [0,1). */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
