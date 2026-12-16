import React, { useId } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE } from "../motion";

export type CamKey = { at: number; zoom: number; x: number; y: number };

/** Sample a keyframed camera at a (fractional) frame with quint in-out between keys. */
export const sampleCam = (keys: CamKey[], f: number) => {
  if (f <= keys[0].at) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (f <= b.at) {
      const t = EASE.quintInOut((f - a.at) / Math.max(1, b.at - a.at));
      return { at: f, zoom: a.zoom + (b.zoom - a.zoom) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
  }
  return keys[keys.length - 1];
};

/**
 * Virtual camera over a fixed-size "stage". Keys give zoom and the focus point
 * (0..1 across the stage). Fast moves get real directional motion blur via an
 * SVG gaussian blur whose X/Y deviation follows the camera's velocity — the same
 * thing a 180° shutter does on a real camera.
 */
export const Camera: React.FC<{
  keys: CamKey[];
  stageW: number;
  stageH: number;
  children: React.ReactNode;
  blur?: number;
  /** Viewport size; defaults to the full video frame. */
  w?: number;
  h?: number;
}> = ({ keys, stageW, stageH, children, blur = 1, w, h }) => {
  const frame = useCurrentFrame();
  const vc = useVideoConfig();
  const width = w ?? vc.width;
  const height = h ?? vc.height;
  const id = useId().replace(/:/g, "");
  const fit = Math.min(width / stageW, height / stageH);
  const at = (f: number) => {
    const c = sampleCam(keys, f);
    const s = fit * c.zoom;
    // place focus point at frame centre, but never reveal past the stage edge when zoomed
    const tx = width / 2 - c.x * stageW * s;
    const ty = height / 2 - c.y * stageH * s;
    return { s, tx, ty };
  };
  const now = at(frame);
  const prev = at(frame - 0.5);
  const vx = Math.abs(now.tx - prev.tx) * 2;
  const vy = Math.abs(now.ty - prev.ty) * 2;
  const vz = Math.abs(now.s - prev.s) * 2 * 400;
  const bx = Math.min(16, (vx + vz) * 0.28 * blur);
  const by = Math.min(16, (vy + vz) * 0.28 * blur);
  const blurOn = bx + by > 0.6;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {blurOn ? (
        <svg width="0" height="0" style={{ position: "absolute" }}>
          <filter id={`mb-${id}`} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation={`${bx.toFixed(2)} ${by.toFixed(2)}`} />
          </filter>
        </svg>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: stageW,
          height: stageH,
          transformOrigin: "0 0",
          transform: `translate(${now.tx}px, ${now.ty}px) scale(${now.s})`,
          filter: blurOn ? `url(#mb-${id})` : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Camera presets. `focus` are points of interest supplied by each UI shot. */
export const presetKeys = (
  preset: "push" | "pan" | "macro" | "static",
  D: number,
  focus: { x: number; y: number; at: number }[],
  base = 0.86,
  macro = 2.0,
): CamKey[] => {
  switch (preset) {
    case "macro": {
      // Open tight on the first detail, glide to the next details on their beats, pull back wide to finish.
      const Z = base * macro;
      const keys: CamKey[] = [{ at: 0, zoom: Z * 1.04, x: focus[0]?.x ?? 0.5, y: focus[0]?.y ?? 0.5 }];
      focus.slice(1).forEach((f) => {
        keys.push({ at: Math.max(keys[keys.length - 1].at + 8, f.at - 14), zoom: Z * 0.96, x: keys[keys.length - 1].x, y: keys[keys.length - 1].y });
        keys.push({ at: f.at, zoom: Z, x: f.x, y: f.y });
      });
      const last = keys[keys.length - 1];
      keys.push({ at: Math.max(last.at + 10, D - 34), zoom: last.zoom * 0.98, x: last.x, y: last.y });
      keys.push({ at: D - 8, zoom: base, x: 0.5, y: 0.5 });
      return keys;
    }
    case "pan":
      return [
        { at: 0, zoom: base * 1.32, x: 0.36, y: 0.48 },
        { at: D, zoom: base * 1.32, x: 0.64, y: 0.52 },
      ];
    case "static":
      return [
        { at: 0, zoom: base, x: 0.5, y: 0.5 },
        { at: D, zoom: base * 1.015, x: 0.5, y: 0.5 },
      ];
    default:
      return [
        { at: 0, zoom: base * 0.94, x: 0.5, y: 0.52 },
        { at: D, zoom: base * 1.04, x: 0.5, y: 0.5 },
      ];
  }
};

/**
 * The camera for custom shots: open on the wide shot (the window or phone filling the frame),
 * then glide to each focus point at its own zoom, never revealing the stage outside `frame`.
 * Works for any viewport: in a much taller frame the wide shot fits the width instead.
 */
export const tourKeys = (
  D: number,
  focus: { x: number; y: number; at: number; zoom?: number }[],
  stage: { w: number; h: number },
  frame: { x: number; y: number; w: number; h: number },
  vw: number,
  vh: number,
  o: { still?: boolean; zoom?: number; contain?: boolean } = {},
): CamKey[] => {
  const fit = Math.min(vw / stage.w, vh / stage.h);
  const cover = Math.max(vw / frame.w, vh / frame.h);
  const contain = Math.min(vw / frame.w, vh / frame.h);
  const tall = o.contain || cover / contain > 1.45;
  const wide = (tall ? contain * 1.04 : cover) / fit;
  const close = (tall ? 2.1 : 1.55) * (o.zoom ?? 1);
  const f0 = { x: frame.x / stage.w, y: frame.y / stage.h, x1: (frame.x + frame.w) / stage.w, y1: (frame.y + frame.h) / stage.h };
  const place = (x: number, y: number, zoom: number): CamKey & { at: number } => {
    const s = fit * zoom;
    const hw = vw / 2 / s / stage.w;
    const hh = vh / 2 / s / stage.h;
    const cx = hw * 2 >= f0.x1 - f0.x ? (f0.x + f0.x1) / 2 : Math.min(f0.x1 - hw, Math.max(f0.x + hw, x));
    const cy = hh * 2 >= f0.y1 - f0.y ? (f0.y + f0.y1) / 2 : Math.min(f0.y1 - hh, Math.max(f0.y + hh, y));
    return { at: 0, zoom, x: cx, y: cy };
  };
  const mid = { x: (f0.x + f0.x1) / 2, y: (f0.y + f0.y1) / 2 };
  if (o.still || !focus.length) return [{ ...place(mid.x, mid.y, wide), at: 0 }, { ...place(mid.x, mid.y, wide * 1.025), at: D }];
  const keys: CamKey[] = [{ ...place(mid.x, mid.y, wide * 1.015), at: 0 }];
  const pts = [...focus].sort((a, b) => a.at - b.at);
  pts.forEach((p, i) => {
    const z = wide * Math.max(1, p.zoom ?? (i === 0 && p.at < 12 ? 1 : close));
    const last = keys[keys.length - 1];
    const arrive = Math.max(last.at + 10, Math.min(D - 2, p.at));
    // never sit still while waiting for the next point: a slow push-in (up to +4.5%) over the hold
    if (arrive - last.at > 30) keys.push({ ...last, at: arrive - 22, zoom: last.zoom * (1 + Math.min(0.045, (arrive - 22 - last.at) / 2600)) });
    keys.push({ ...place(p.x, p.y, z), at: arrive });
  });
  const end = keys[keys.length - 1];
  if (end.at < D) keys.push({ ...place(end.x, end.y, end.zoom * 1.025), at: D });
  return keys;
};

/** Linear interpolation helper clamped to range. */
export const lerp = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
