/**
 * Shared building blocks for the launch-film templates: fonts, text splitting and fitting,
 * texture layers (grain, glow, grids), the customer's footage as a backdrop, and the product shot
 * renderer every template frames in its own way.
 */
import React, { createContext, useContext } from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, random, useCurrentFrame, useVideoConfig } from "remotion";
import { asset } from "../asset";
import { Camera, presetKeys } from "../core/Camera";
import { Mark } from "../core/Mark";
import { ClipScene, PageScene, RebuildScene } from "../footage";
import { EASE, tween, useLayout } from "../motion";
import { ExplodedScene, UiScene } from "../scenes";
import { FieldContext, alpha, luminance, useFootage, useTheme, type FieldColors } from "../theme";
import type { Brand, Scene, VideoSpec } from "../types";
import { shotKeys, shotOf } from "../shots";

/* ------------------------------------------------------------------ fonts */

const INDIC = "'Noto Sans Devanagari Variable', 'Noto Sans Bengali Variable', 'Noto Sans Tamil Variable', 'Noto Sans Telugu Variable', 'Noto Sans Gujarati Variable'";
const stack = (f: string, fb = "'Inter Variable', sans-serif") => `${f}, ${INDIC}, ${fb}`;
export const F = {
  mona: stack("'Mona Sans Variable'"),
  hubot: stack("'Hubot Sans Variable'"),
  anton: stack("'Anton'", "'Archivo Variable', sans-serif"),
  archivo: stack("'Archivo Variable'"),
  serif: stack("'Instrument Serif'", "Georgia, serif"),
  hanken: stack("'Hanken Grotesk Variable'"),
  geist: stack("'Geist Variable'"),
  mono: stack("'JetBrains Mono Variable'", "ui-monospace, monospace"),
  geistMono: stack("'Geist Mono Variable'", "ui-monospace, monospace"),
  brico: stack("'Bricolage Grotesque Variable'"),
  space: stack("'Space Grotesk Variable'"),
  jakarta: stack("'Plus Jakarta Sans Variable'"),
  display: stack("'Inter Display'"),
};
const F_BASE = { ...F };
/** Faces a brand typeface replaces (the sans display faces). Serif, condensed and mono faces keep the template's character. */
const BRAND_FACES = ["mona", "hubot", "archivo", "hanken", "geist", "brico", "space", "jakarta", "display"] as const;
/** Point the template's sans faces at the product's own display face (or restore them). Called once per render, before any scene. */
export const applyBrandFaces = (brand: { fontDisplay?: string; typeface?: "brand" | "template" }) => {
  Object.assign(F, F_BASE);
  if (brand.typeface !== "template" && brand.fontDisplay) for (const k of BRAND_FACES) F[k] = stack(`'${brand.fontDisplay}'`);
};
/** Families each template needs loaded before the first frame. */
export const familyOf = (stackStr: string) => stackStr.split(",")[0].replace(/'/g, "").trim();

/* --------------------------------------------------------------- context */

export type VoLine = { from: number; len: number; text: string; words?: number[] };
export type TplRuntime = { spec: VideoSpec; index: number; count: number; vo: VoLine[] };
export const TplContext = createContext<TplRuntime | null>(null);
export const useTpl = () => {
  const c = useContext(TplContext);
  if (!c) throw new Error("TplContext missing");
  return c;
};

/* ------------------------------------------------------------------ text */

export type Word = { w: string; hl: boolean; i: number; line: number };
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}₹$%]/gu, "");

/** Split a headline into lines (on \n) and words, marking the highlighted phrase. */
export const splitWords = (text: string, highlight?: string): { lines: Word[][]; count: number } => {
  const hl = (highlight ?? "").split(/\s+/).map(norm).filter(Boolean);
  let i = 0;
  const lines = text.split("\n").map((line, li) => {
    const ws = line.split(" ").filter(Boolean);
    // mark the run of words matching the highlight phrase
    const marks = ws.map(() => false);
    if (hl.length) {
      for (let s = 0; s + hl.length <= ws.length; s++) {
        if (hl.every((h, k) => norm(ws[s + k]) === h)) for (let k = 0; k < hl.length; k++) marks[s + k] = true;
      }
    }
    return ws.map((w, wi) => ({ w, hl: marks[wi], i: i++, line: li }));
  });
  return { lines, count: i };
};

/** Font size that fits the longest line into `maxW` (em = average glyph advance of the face). */
export const fitSize = (text: string, maxW: number, em: number, max: number, min = 36) => {
  const longest = Math.max(...text.split("\n").map((l) => l.length), 1);
  return Math.round(Math.max(min, Math.min(max, maxW / (longest * em))));
};

/** Render lines of words with a per-word renderer; lines are blocks, words wrap inside them. */
export const Words: React.FC<{
  text: string;
  highlight?: string;
  align?: "left" | "center" | "right";
  gap?: string;
  lineStyle?: (line: number) => React.CSSProperties;
  render: (w: Word, n: number) => React.ReactNode;
  style?: React.CSSProperties;
}> = ({ text, highlight, align = "left", gap = "0.24em", lineStyle, render, style }) => {
  const { lines, count } = splitWords(text, highlight);
  return (
    <div style={{ textAlign: align, ...style }}>
      {lines.map((ws, li) => (
        <div key={li} style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start", columnGap: gap, ...lineStyle?.(li) }}>
          {ws.map((w) => (
            <React.Fragment key={w.i}>{render(w, count)}</React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
};

/* -------------------------------------------------------------- textures */

/**
 * Film grain: a tile of light and dark specks shifted every frame (cheap, deterministic). Drawn with
 * normal blending: blend modes over large layers leave tile seams in Chrome's renders.
 */
export const Grain: React.FC<{ opacity?: number; blend?: string }> = ({ opacity = 0.06 }) => {
  const f = useCurrentFrame();
  const x = Math.floor(random(`gx${f}`) * 512), y = Math.floor(random(`gy${f}`) * 512);
  return <AbsoluteFill style={{ backgroundImage: `url(${asset("tpl/grain2.png")})`, backgroundPosition: `${x}px ${y}px`, opacity: opacity * 1.5, pointerEvents: "none" }} />;
};

/** Soft radial light. */
export const Glow: React.FC<{ color: string; x?: string; y?: string; size?: string; opacity?: number }> = ({ color, x = "50%", y = "50%", size = "60%", opacity = 1 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(${size} ${size} at ${x} ${y}, ${color}, transparent 70%)`, opacity }} />
);

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(0,0,0,${strength}) 100%)`, pointerEvents: "none" }} />
);

/** Dot grid fading out from the centre, drifting slowly. */
export const DotGrid: React.FC<{ color: string; gap?: number; dot?: number; drift?: number }> = ({ color, gap = 34, dot = 1.4, drift = 0.25 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(circle, ${color} ${dot}px, transparent ${dot + 0.6}px)`,
        backgroundSize: `${gap}px ${gap}px`,
        backgroundPosition: `${(f * drift) % gap}px ${(f * drift * 0.5) % gap}px`,
        maskImage: "radial-gradient(ellipse 70% 65% at 50% 45%, black 20%, transparent 80%)",
        WebkitMaskImage: "radial-gradient(ellipse 70% 65% at 50% 45%, black 20%, transparent 80%)",
      }}
    />
  );
};

/* -------------------------------------------------------------- colour */

const hsl = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return { h: h * 360, s, l };
};
export const fromHsl = (h: number, s: number, l: number) => {
  h = ((h % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => {
    t = (t + 1) % 1;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  return "#" + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
};
/** Keep the brand's hue but set saturation/lightness for a template's look. */
export const tune = (hex: string, s: number | null, l: number | null) => {
  const c = hsl(hex);
  return fromHsl(c.h, s ?? c.s, l ?? c.l);
};
export const hueOf = (hex: string) => hsl(hex).h;
export const onColor = (bg: string) => (luminance(bg) > 0.58 ? "#0b0b0c" : "#ffffff");
/** A palette the existing UI shots understand (light/dark comes from paper). */
export const brandWith = (b: Brand, p: Partial<Brand>): Brand => ({ ...b, ...p });

/* ------------------------------------------------------------ footage bg */

/** The scene's footage (recording, screenshot) as a full-bleed backdrop. */
export const FootageBg: React.FC<{ scene: Scene; blur?: number; dim?: number; push?: number }> = ({ scene, blur = 6, dim = 0.7, push = 0.1 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D, fps } = useVideoConfig();
  const fx = useFootage(scene.asset);
  const v = fx?.video;
  const img = !v ? (fx?.desktop ?? fx?.mobile) : undefined;
  if (!v && !img) return null;
  const start = scene.clipStart ?? 0;
  const avail = v ? Math.max(1, Math.floor(((scene.clipEnd ?? start + D / fps) - start) * fps)) : 0;
  const s = 1.06 + tween(f, [0, D], [0, push], (t) => t);
  return (
    <AbsoluteFill style={{ transform: `scale(${s})` }}>
      {v ? (
        <Freeze frame={avail - 1} active={f >= avail}>
          <OffthreadVideo src={asset(v.src)} startFrom={Math.round(start * fps)} muted style={{ width: W, height: H, objectFit: "cover", filter: `blur(${blur}px)` }} />
        </Freeze>
      ) : (
        <Img src={asset(img!.src)} style={{ width: W, height: H, objectFit: "cover", objectPosition: "top", filter: `blur(${blur}px)` }} />
      )}
      <AbsoluteFill style={{ background: `rgba(0,0,0,${dim})` }} />
    </AbsoluteFill>
  );
};
export const hasFootage = (scene: Scene, footage?: VideoSpec["footage"]) => !!scene.asset && !!footage?.some((f) => f.id === scene.asset && (f.video || f.desktop || f.mobile));

/* ----------------------------------------------------------- product shot */

/** The product shot of a scene (built-in UI, page, recording or rebuild), drawn by the existing engine. */
export const ProductInner: React.FC<{ scene: Scene }> = ({ scene: s }) => {
  // Templates draw their own captions: the engine's chip is switched off.
  const scene = { ...s, headline: "" };
  switch (scene.type) {
    case "page":
      return <PageScene scene={scene} />;
    case "clip":
      return <ClipScene scene={scene} />;
    case "rebuild":
      return <RebuildScene scene={scene} />;
    case "exploded":
      return <ExplodedScene scene={scene} />;
    default:
      return <UiScene scene={scene} />;
  }
};

/** A built-in UI shot in a box of any size (for split layouts). */
export const ShotBox: React.FC<{ scene: Scene; w: number; h: number; zoom?: number }> = ({ scene, w, h, zoom }) => {
  const { durationInFrames: D } = useVideoConfig();
  const { landscape } = useLayout();
  const shot = shotOf(scene);
  const S = shot.Component;
  const keys = shotKeys(scene, shot, D, w, h, () => presetKeys(scene.camera ?? "push", D, shot.focus(D), zoom ?? (landscape ? 1.45 : shot.stage.w > shot.stage.h ? 1.9 : 1.3)));
  return (
    <Camera keys={keys} stageW={shot.stage.w} stageH={shot.stage.h} w={w} h={h} blur={shot.blur ?? 1}>
      <S D={D} items={undefined} />
    </Camera>
  );
};

/** Field colours for product scenes drawn on a template backdrop. */
export const FieldOn: React.FC<{ c: FieldColors; children: React.ReactNode }> = ({ c, children }) => <FieldContext.Provider value={c}>{children}</FieldContext.Provider>;
export const fieldFor = (bg: string, fg: string, accent: string): FieldColors => ({ bg, fg, muted: alpha(fg, 0.58), rule: alpha(fg, 0.14), accent, dark: luminance(bg) < 0.5 });

/* --------------------------------------------------------------- logo */

/** Brand mark + name in the template's display face. */
export const Logo: React.FC<{ size: number; color: string; font: string; weight?: number; tracking?: string; p?: number; upper?: boolean; stretch?: string }> = ({ size, color, font, weight = 650, tracking = "-0.04em", p = 1, upper, stretch }) => {
  const { brand } = useTheme();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.34 }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * p})`, opacity: p }}>
        <Mark size={size * 1.05} color={color} />
      </div>
      <div style={{ overflow: "hidden", paddingBottom: "0.1em" }}>
        <div style={{ fontFamily: font, fontWeight: weight, fontSize: size, letterSpacing: tracking, color, lineHeight: 1, transform: `translateY(${(1 - p) * 105}%)`, textTransform: upper ? "uppercase" : undefined, fontStretch: stretch }}>{brand.name}</div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------- helpers */

export const useP = (a: number, b: number, ease: (t: number) => number = EASE.expoOut) => tween(useCurrentFrame(), [a, b], [0, 1], ease);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const cleanUrl = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** Break a one-line headline into 2-3 balanced lines (for poster lockups). */
export const balance = (text: string, maxLines = 3) => {
  if (text.includes("\n")) return text;
  const ws = text.split(" ").filter(Boolean);
  if (ws.length <= 2) return ws.join("\n");
  const n = Math.min(maxLines, ws.length <= 4 ? 2 : 3);
  const per = Math.ceil(ws.length / n);
  const out: string[] = [];
  for (let i = 0; i < ws.length; i += per) out.push(ws.slice(i, i + per).join(" "));
  return out.join("\n");
};

/** Beat pulse (1 at each beat, decaying): cuts are on 15-frame beats at 120 BPM. */
export const beatPulse = (f: number, every = 15, decay = 6) => Math.exp(-(f % every) / decay);
