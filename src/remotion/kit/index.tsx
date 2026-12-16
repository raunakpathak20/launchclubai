/**
 * launchcut/kit — the API a coding agent uses to write custom product shots.
 *
 * A shot is your product's real UI, rebuilt as a React component that animates over frames:
 * the cursor moves, a field types itself, a button is pressed, the result appears. The film's
 * camera then flies over it, landing on the `focus` points you give, and the `cues` add sound.
 *
 *   import { defineShot, Browser, Cursor, Typed, p01 } from "launchcut/kit";
 *   import { useCurrentFrame } from "remotion";
 *
 *   const Board = () => {
 *     const f = useCurrentFrame();
 *     return (
 *       <Browser url="app.acme.dev/board" theme="light">
 *         <h1 style={{ opacity: p01(f, 6) }}>Sprint 14</h1>
 *         ...
 *       </Browser>
 *     );
 *   };
 *   export default defineShot({ frames: 150, focus: [{ x: 0.3, y: 0.4, at: 0 }], cues: [{ at: 40, sfx: "click" }], Component: Board });
 *
 * Coordinates: a desktop shot is drawn on a 1920x1200 stage. <Browser> places a window there whose
 * content area is 1440x856 CSS px (a real 1440-wide desktop), at stage offset (240, 194).
 * Use `bx(x)`/`by(y)` to turn content px into stage px (for <Cursor>), and `fx(x)`/`fy(y)` to turn
 * content px into 0..1 focus points. A phone shot uses `stage: "phone"` and <Phone>, whose screen is
 * 390x844 CSS px (an iPhone); use `px(x)`/`py(y)` and `pfx(x)`/`pfy(y)` the same way.
 */
import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { EASE, tween } from "../motion";
import { useTheme } from "../theme";
import { asset } from "../asset";
import { DESK, type Cue, type Focus, type Shot } from "../ui/shot";

export { Cursor, type CursorKey } from "../core/Cursor";
export { Typed, typedEnd, Spinner, CheckDraw, CountUp, Pill, Mono, shadow } from "../core/kit";
export { EASE, tween, useSpring, SPRINGS, rand } from "../motion";
export { alpha, luminance, useTheme, MONO } from "../theme";
export { asset } from "../asset";
export type { Cue, Focus, Shot, Sfx } from "../ui/shot";

/* ------------------------------------------------------------------ geometry */

/** Desktop stage and the browser window's content box on it. */
export const STAGE = { w: DESK.w, h: DESK.h };
export const CONTENT = { x: DESK.wx, y: DESK.wy + DESK.bar, w: DESK.ww, h: DESK.wh - DESK.bar };
/** Content px → stage px (for <Cursor> keys). */
export const bx = (x: number) => CONTENT.x + x;
export const by = (y: number) => CONTENT.y + y;
/** Content px → 0..1 of the stage (for focus points). */
export const fx = (x: number) => bx(x) / STAGE.w;
export const fy = (y: number) => by(y) / STAGE.h;

/** Phone stage: an iPhone-sized screen (390x844 CSS px) scaled up and centred. */
export const PHONE_STAGE = { w: 1500, h: 1500 };
const PS = 1.5;
const PHONE_W = 390 * PS, PHONE_H = 844 * PS, BEZEL = 16;
export const PHONE_SCREEN = { x: (PHONE_STAGE.w - PHONE_W) / 2, y: (PHONE_STAGE.h - PHONE_H) / 2, w: 390, h: 844, scale: PS };
/** What fills the frame in a wide shot: the browser window, or the whole phone. */
export const WINDOW = { x: DESK.wx, y: DESK.wy, w: DESK.ww, h: DESK.wh };
export const PHONE_FRAME = { x: PHONE_SCREEN.x - BEZEL - 6, y: PHONE_SCREEN.y - BEZEL - 6, w: PHONE_W + 2 * BEZEL + 12, h: PHONE_H + 2 * BEZEL + 12 };
export const px = (x: number) => PHONE_SCREEN.x + x * PS;
export const py = (y: number) => PHONE_SCREEN.y + y * PS;
export const pfx = (x: number) => px(x) / PHONE_STAGE.w;
export const pfy = (y: number) => py(y) / PHONE_STAGE.h;

/* -------------------------------------------------------------------- timing */

/** 0 → 1 between frames [at, at + dur] with an expo ease-out. The workhorse for every reveal. */
export const p01 = (f: number, at: number, dur = 14, ease: (t: number) => number = EASE.expoOut) => tween(f, [at, at + dur], [0, 1], ease);
/** 1 for the 7 frames after `at` while a button is pressed (a sine bump), else 0. Use as scale(1 - press * 0.04). */
export const press = (f: number, at: number) => {
  const d = f - at;
  return d >= 0 && d < 7 ? Math.sin((d / 7) * Math.PI) : 0;
};
/** Style for an element that fades and rises in at `at`. */
export const appear = (f: number, at: number, dist = 12, dur = 16): React.CSSProperties => {
  const p = p01(f, at, dur);
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)` };
};

/* -------------------------------------------------------------------- frames */

type Tone = "light" | "dark";

/** A desktop browser window on the stage. Children are laid out in a 1440x856 content box (position them absolutely). */
export const Browser: React.FC<{ url?: string; theme?: Tone; background?: string; children: React.ReactNode; font?: string }> = ({ url, theme = "light", background, children, font }) => {
  const t = useTheme();
  const dark = theme === "dark";
  return (
    <div
      style={{
        position: "absolute", left: DESK.wx, top: DESK.wy, width: DESK.ww, height: DESK.wh, borderRadius: 14, overflow: "hidden",
        background: background ?? (dark ? "#0B0C0F" : "#FFFFFF"), fontFamily: font ?? t.font,
        boxShadow: dark
          ? "0 0 0 1px rgba(255,255,255,0.09), 0 30px 80px rgba(0,0,0,0.5), 0 8px 20px rgba(0,0,0,0.3)"
          : "0 0 0 1px rgba(15,17,22,0.08), 0 30px 80px rgba(15,17,22,0.16), 0 8px 20px rgba(15,17,22,0.08)",
      }}
    >
      <div style={{ height: DESK.bar, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", background: dark ? "#111216" : "#F4F4F5", borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)"}` }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 99, background: dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.13)" }} />)}
        {url ? (
          <div style={{ margin: "0 auto", transform: "translateX(-30px)", height: 26, minWidth: 360, padding: "0 16px", borderRadius: 8, background: dark ? "rgba(255,255,255,0.05)" : "#FFFFFF", border: dark ? "none" : "1px solid rgba(0,0,0,0.06)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)", fontSize: 14 }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
            {url}
          </div>
        ) : null}
      </div>
      <div style={{ position: "absolute", left: 0, top: DESK.bar, width: CONTENT.w, height: CONTENT.h, overflow: "hidden", color: dark ? "#EDEDEF" : "#121316" }}>{children}</div>
    </div>
  );
};

/** A bare desktop app window (no URL bar), e.g. for an Electron or native app. Same 1440x856 content box. */
export const AppWindow: React.FC<{ title?: string; theme?: Tone; background?: string; children: React.ReactNode; font?: string }> = ({ title, theme = "light", background, children, font }) => (
  <Browser theme={theme} background={background} font={font} url={undefined}>
    {title ? <div style={{ position: "absolute", top: -DESK.bar, left: 0, right: 0, height: DESK.bar, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, opacity: 0.55 }}>{title}</div> : null}
    {children}
  </Browser>
);

/** A phone on the phone stage. Children are laid out in a 390x844 screen (position them absolutely). */
export const Phone: React.FC<{ theme?: Tone; background?: string; children: React.ReactNode; font?: string; statusBar?: boolean }> = ({ theme = "light", background, children, font, statusBar = true }) => {
  const t = useTheme();
  const dark = theme === "dark";
  const ink = dark ? "#F2F2F4" : "#111215";
  return (
    <div style={{ position: "absolute", left: PHONE_SCREEN.x - BEZEL, top: PHONE_SCREEN.y - BEZEL, width: PHONE_W + BEZEL * 2, height: PHONE_H + BEZEL * 2, borderRadius: 86, background: "#0A0A0C", boxShadow: "0 0 0 2px #2A2A2E, 0 40px 100px rgba(0,0,0,0.35), 0 10px 30px rgba(0,0,0,0.25)" }}>
      <div style={{ position: "absolute", left: BEZEL, top: BEZEL, width: 390, height: 844, transform: `scale(${PS})`, transformOrigin: "0 0", borderRadius: 48, overflow: "hidden", background: background ?? (dark ? "#000" : "#FFF"), color: ink, fontFamily: font ?? t.font }}>
        {children}
        {statusBar ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 50, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 34px", fontSize: 15, fontWeight: 600, color: ink, pointerEvents: "none" }}>
            <span>9:41</span>
            <span style={{ position: "absolute", left: "50%", top: 11, width: 122, height: 34, marginLeft: -61, borderRadius: 20, background: "#000" }} />
            <span style={{ display: "flex", gap: 5, alignItems: "center" }}>
              <svg width="18" height="11" viewBox="0 0 18 11" fill={ink}><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="6" rx="1" /><rect x="10" y="2.5" width="3" height="8.5" rx="1" /><rect x="15" y="0" width="3" height="11" rx="1" /></svg>
              <span style={{ width: 25, height: 12, borderRadius: 4, border: `1.5px solid ${ink}`, opacity: 0.9, position: "relative" }}><span style={{ position: "absolute", inset: 1.5, right: 5, borderRadius: 2, background: ink }} /></span>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
};

/* ----------------------------------------------------------------- effects */

/** A soft ring that pulses around a box (content px) to point at what just changed. */
export const Highlight: React.FC<{ x: number; y: number; w: number; h: number; at: number; until?: number; color?: string; radius?: number }> = ({ x, y, w, h, at, until = 1e9, color, radius = 12 }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  const k = p01(f, at, 12) * (1 - p01(f, until, 10));
  if (k <= 0) return null;
  const c = color ?? brand.accent;
  const pulse = 0.5 + 0.5 * Math.sin((f - at) / 6);
  return <div style={{ position: "absolute", left: x - 6, top: y - 6, width: w + 12, height: h + 12, borderRadius: radius + 6, border: `2px solid ${c}`, boxShadow: `0 0 0 ${4 + pulse * 6}px color-mix(in srgb, ${c} ${18 * k}%, transparent)`, opacity: k, pointerEvents: "none" }} />;
};

/** Click ripple at a point (content px). */
export const Ripple: React.FC<{ x: number; y: number; at: number; color?: string }> = ({ x, y, at, color = "rgba(0,0,0,0.18)" }) => {
  const f = useCurrentFrame();
  const d = f - at;
  if (d < 0 || d > 18) return null;
  const p = d / 18;
  return <div style={{ position: "absolute", left: x - 40 * p, top: y - 40 * p, width: 80 * p, height: 80 * p, borderRadius: 99, background: color, opacity: 1 - p, pointerEvents: "none" }} />;
};

/** A toast that slides in at `at` (content px position of its top-right corner). */
export const Toast: React.FC<{ text: string; at: number; until?: number; x?: number; y?: number; tone?: "success" | "neutral"; theme?: Tone }> = ({ text, at, until = 1e9, x = CONTENT.w - 28, y = 24, tone = "success", theme = "light" }) => {
  const f = useCurrentFrame();
  const k = p01(f, at, 16) * (1 - p01(f, until, 12));
  if (k <= 0) return null;
  const dark = theme === "dark";
  return (
    <div style={{ position: "absolute", right: CONTENT.w - x, top: y, transform: `translateY(${(1 - k) * -16}px)`, opacity: k, display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", borderRadius: 12, background: dark ? "#1A1B20" : "#FFFFFF", color: dark ? "#EDEDEF" : "#121316", boxShadow: "0 12px 30px rgba(0,0,0,0.16), 0 0 0 1px rgba(0,0,0,0.06)", fontSize: 16, fontWeight: 550 }}>
      {tone === "success" ? <span style={{ width: 20, height: 20, borderRadius: 99, background: "#16A34A", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>✓</span> : null}
      {text}
    </div>
  );
};

/** An image from the product's own folder (launchcut/assets/...). */
export const ProductImage: React.FC<{ src: string; style?: React.CSSProperties }> = ({ src, style }) => <Img src={asset(src)} style={style} />;

/* -------------------------------------------------------------------- shots */

export type ShotDef = {
  /** "desktop" (default, 1920x1200 with <Browser>/<AppWindow>), "phone" (with <Phone>), or a custom size. */
  stage?: "desktop" | "phone" | { w: number; h: number };
  /** Frames the shot needs to play out. The scene is never cut shorter than this. */
  frames?: number;
  /** Where the camera looks, in 0..1 of the stage, from frame `at` on. Use fx/fy (or pfx/pfy) to convert. */
  focus: Focus[] | ((D: number) => Focus[]);
  /** Sound for each interaction. */
  cues?: Cue[] | ((D: number) => Cue[]);
  Component: React.FC<{ D: number }>;
  /** Camera motion blur (default 0.4; text-heavy UIs read better low). */
  blur?: number;
  /** Framing for vertical/square films: own focus points and a zoom multiplier. */
  tall?: { focus?: Focus[] | ((D: number) => Focus[]); zoom?: number };
  /** The box (stage px) that fills the frame in the wide shot. Default: the browser window, or the phone. */
  frame?: { x: number; y: number; w: number; h: number };
};

const fn = <T,>(v: T | ((D: number) => T)) => (typeof v === "function" ? (v as (D: number) => T) : () => v);

/** Turn a shot definition into what the film engine plays. `export default defineShot({...})` from every shot file. */
export const defineShot = (d: ShotDef): Shot & { frames?: number } => ({
  stage: d.stage === "phone" ? PHONE_STAGE : !d.stage || d.stage === "desktop" ? STAGE : d.stage,
  focus: fn(d.focus),
  cues: fn(d.cues ?? []),
  Component: d.Component as Shot["Component"],
  blur: d.blur ?? 0.4,
  tall: d.tall ? { focus: d.tall.focus ? fn(d.tall.focus) : undefined, zoom: d.tall.zoom } : undefined,
  frame: d.frame ?? (d.stage === "phone" ? PHONE_FRAME : !d.stage || d.stage === "desktop" ? WINDOW : undefined),
  frames: d.frames,
});
