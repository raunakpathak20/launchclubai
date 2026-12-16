import type React from "react";
import type { Item } from "../types";

export type Sfx = "click" | "type" | "success" | "tap" | "pop" | "whoosh" | "swipe";
export type Cue = { at: number; sfx: Sfx; len?: number; vol?: number };
/** A point the camera lands on at frame `at` (0..1 of the stage). `zoom` (custom shots): 1 = the wide shot, 1.6 = a close-up. */
export type Focus = { x: number; y: number; at: number; zoom?: number };

export type ShotProps = { D: number; items?: Item[] };

/**
 * A product shot: a realistic UI drawn on a fixed-size stage, plus the points a
 * camera should visit and the sound cues its interactions make.
 */
export type Shot = {
  stage: { w: number; h: number };
  focus: (D: number) => Focus[];
  cues: (D: number, items?: Item[]) => Cue[];
  Component: React.FC<ShotProps>;
  /** Motion-blur strength for camera moves (default 1). Dense, text-heavy UIs read better with less. */
  blur?: number;
  /** Framing for tall frames (9:16, 4:5, 1:1) when the desktop focus points would crop the story: own focus points and a zoom multiplier. */
  tall?: { focus?: (D: number) => Focus[]; zoom?: number };
  /** Custom shots: the stage box (window or phone screen) that fills the frame in the wide shot. The camera tours the focus points inside it and never shows the stage around it. */
  frame?: { x: number; y: number; w: number; h: number };
};

/** Stage geometry shared by desktop shots. */
export const DESK = { w: 1920, h: 1200, wx: 240, wy: 150, ww: 1440, wh: 900, bar: 44 };
/** Content origin (inside window, below title bar) in stage px. */
export const cx = (x: number) => DESK.wx + x;
export const cy = (y: number) => DESK.wy + DESK.bar + y;
export const fx = (x: number) => cx(x) / DESK.w;
export const fy = (y: number) => cy(y) / DESK.h;
