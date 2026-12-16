/**
 * SIGNATURE — the flagship film (premium tier). Liquid light and glass.
 *
 * World: obsidian black with a living aurora drawn from the brand hue (three related hues plus a
 * pearl light that drift slowly), fine grain, nothing else.
 * Opener: darkness, then a braided ribbon of iridescent light paints an S across the frame. The
 * aurora blooms in behind it and the headline resolves word by word out of deep focus (blur → sharp,
 * tracking in), the key words in a moving chrome gradient.
 * Type: Inter Display (Inter's optical-size cut), tight and silver; chrome-gradient highlight.
 * Product: a graphite device with a glass edge, floating in 3D with a slow camera drift, an ambient
 * glow under it and a soft reflection on the floor.
 * Edit: a glass slab that refracts the next shot in, exposure blooms and dolly-throughs.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { ThemeContext, alpha, useTheme } from "../theme";
import type { Scene } from "../types";
import { F, FootageBg, Grain, Logo, ShotBox, Vignette, Words, brandWith, cleanUrl, fieldFor, fitSize, fromHsl, hasFootage, hueOf, onColor, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const BG = "#05060A";
const FG = "#F5F5F7";
const DIM = "rgba(245,245,247,.6)";
const FAINT = "rgba(245,245,247,.36)";
/** Lit device screens: the field around the product UI. */
const SCREEN = "#EEEEF2";

/* ---------------------------------------------------------------- palette */

type Pal = { a: string; b: string; c: string; pearl: string };
const pal = (accent: string): Pal => {
  const h = hueOf(accent);
  return { a: tune(accent, 0.86, 0.64), b: fromHsl(h + 40, 0.82, 0.68), c: fromHsl(h - 48, 0.78, 0.62), pearl: fromHsl(h + 12, 0.6, 0.93) };
};
const usePal = () => {
  const { brand } = useTheme();
  return useMemo(() => pal(brand.accent), [brand.accent]);
};

/** Iridescent chrome: pearl → hues → white → hues → pearl. Animate background-position to make it move. */
const chrome = (P: Pal) => `linear-gradient(100deg, ${P.pearl} 0%, ${P.b} 22%, ${P.a} 45%, ${P.c} 70%, ${P.a} 86%, ${P.pearl} 100%)`;
/** Slow drift of the chrome gradient (kept away from the pearl ends so the word always reads coloured). */
const chromePos = (t: number) => `${(40 + 22 * Math.sin(t / 46)).toFixed(2)}% 50%`;
const clip = (img: string): React.CSSProperties => ({ backgroundImage: img, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" });

const disp = (size: number, weight = 600): React.CSSProperties => ({ fontFamily: F.display, fontWeight: weight, fontSize: size, letterSpacing: "-0.045em", lineHeight: 1.04 });
const label = (size: number): React.CSSProperties => ({ fontFamily: F.display, fontWeight: 500, fontSize: size, letterSpacing: "0.26em", textTransform: "uppercase", color: DIM });

/* --------------------------------------------------------------- the world */

/** Obsidian with three slow-drifting light fields and a pearl highlight, darkened at the top and bottom. */
const Aurora: React.FC<{ k?: number; y?: number; seed?: number }> = ({ k = 1, y = 58, seed = 0 }) => {
  const f = useCurrentFrame() + seed * 97;
  const P = usePal();
  const blob = (i: number, col: string, size: number, op: number) => {
    const x = 50 + 30 * Math.sin(f / 150 + i * 2.1);
    const yy = y + 15 * Math.cos(f / 175 + i * 1.3);
    return `radial-gradient(${size}% ${size * 0.85}% at ${x.toFixed(2)}% ${yy.toFixed(2)}%, ${alpha(col, op * k)} 0%, transparent 70%)`;
  };
  return (
    <AbsoluteFill
      style={{
        background: [
          `linear-gradient(180deg, ${BG} 0%, ${alpha(BG, 0)} 34%, ${alpha(BG, 0)} 66%, ${BG} 100%)`,
          blob(3, P.pearl, 26, 0.16),
          blob(0, P.a, 62, 0.5),
          blob(1, P.b, 48, 0.34),
          blob(2, P.c, 56, 0.42),
          BG,
        ].join(", "),
      }}
    />
  );
};

/* ------------------------------------------------------------ light ribbon */

type Pt = [number, number];
type Seg = [Pt, Pt, Pt, Pt];
const bez = (s: Seg, t: number): Pt => {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]];
};
const dOf = (segs: Seg[]) => `M ${segs[0][0][0].toFixed(1)} ${segs[0][0][1].toFixed(1)} ` + segs.map((s) => `C ${s[1].map((v) => v.toFixed(1)).join(" ")} ${s[2].map((v) => v.toFixed(1)).join(" ")} ${s[3].map((v) => v.toFixed(1)).join(" ")}`).join(" ");
/** Point at a fraction of the path's arc length (sampled). */
const along = (segs: Seg[], frac: number): Pt => {
  const pts: Pt[] = [];
  segs.forEach((s) => {
    for (let i = 0; i <= 60; i++) pts.push(bez(s, i / 60));
  });
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const target = Math.max(0, Math.min(1, frac)) * cum[cum.length - 1];
  let i = cum.findIndex((c) => c >= target);
  if (i <= 0) return pts[0];
  const t = (target - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
};

/**
 * A braided ribbon of light painted along a path: a moving lit segment (head → tail) made of several
 * fine strands that twist around each other, a soft glow and a bright glint at the head.
 * `hold` keeps the whole path lit once drawn (for the end-card loop).
 */
const Ribbon: React.FC<{ path: (W: number, H: number, o: number) => Seg[]; start: number; dur: number; tail?: number; hold?: boolean; strands?: number; opacity?: number; id: string }> = ({ path, start, dur, tail = 0.42, hold, strands = 5, opacity = 1, id }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const P = usePal();
  const head = tween(f, [start, start + dur], [0, hold ? 1 : 1 + tail], EASE.cubicInOut);
  if (head <= 0 || (!hold && head >= 1 + tail)) return null;
  const len = hold ? head : tail;
  const off = -(head - len);
  const glint = head <= 1 ? along(path(W, H, 0), head) : null;
  const gid = `rg-${id}`;
  const fade = hold ? 1 : 1;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: opacity * fade, pointerEvents: "none" }}>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={W} y2={H * 0.3}>
          <stop offset="0" stopColor={P.c} />
          <stop offset="0.35" stopColor={P.a} />
          <stop offset="0.55" stopColor={P.pearl} />
          <stop offset="0.75" stopColor={P.b} />
          <stop offset="1" stopColor={P.a} />
        </linearGradient>
        <filter id={`${gid}-blur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={H * 0.012} />
        </filter>
      </defs>
      {/* glow */}
      <path d={dOf(path(W, H, 0))} pathLength={1} fill="none" stroke={`url(#${gid})`} strokeWidth={H * 0.04} strokeLinecap="round" strokeDasharray={`${len} 3`} strokeDashoffset={off} opacity={0.5} filter={`url(#${gid}-blur)`} />
      {/* braided strands */}
      {Array.from({ length: strands }, (_, i) => {
        const o = (i - (strands - 1) / 2) * H * 0.011 * (1 + 0.7 * Math.sin(f / 16 + i * 1.7));
        return (
          <path key={i} d={dOf(path(W, H, o))} pathLength={1} fill="none" stroke={i === Math.floor(strands / 2) ? "#FFFFFF" : `url(#${gid})`} strokeWidth={i === Math.floor(strands / 2) ? H * 0.0026 : H * (0.0016 + 0.0011 * ((i * 7) % 3))} strokeLinecap="round" strokeDasharray={`${len} 3`} strokeDashoffset={off} opacity={0.55 + 0.4 * Math.abs(Math.sin(f / 22 + i))} />
        );
      })}
      {/* glint */}
      {glint ? (
        <>
          <circle cx={glint[0]} cy={glint[1]} r={H * 0.07} fill={`url(#${gid}-glint)`} />
          <radialGradient id={`${gid}-glint`}>
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
            <stop offset="0.18" stopColor={P.pearl} stopOpacity={0.6} />
            <stop offset="1" stopColor={P.a} stopOpacity={0} />
          </radialGradient>
          <ellipse cx={glint[0]} cy={glint[1]} rx={H * 0.16} ry={H * 0.004} fill="#FFFFFF" opacity={0.5} />
        </>
      ) : null}
    </svg>
  );
};

/** The opener's S-curve, from low-left to high-right; `o` shifts the inner control points (strand twist). */
const sCurve = (W: number, H: number, o: number): Seg[] => [
  [[-0.08 * W, 0.8 * H], [0.32 * W, 1.12 * H + o], [0.58 * W, -0.12 * H - o], [1.08 * W, 0.3 * H]],
];
/** The counter-curve: from high-left down through the middle to low-right. */
const sCurve2 = (W: number, H: number, o: number): Seg[] => [
  [[-0.06 * W, 0.18 * H], [0.36 * W, -0.1 * H - o], [0.62 * W, 1.08 * H + o], [1.08 * W, 0.66 * H]],
];
/** An ellipse around the centre (four cubics), starting at the left. */
const loop = (rx: number, ry: number, cy = 0.5) => (W: number, H: number, o: number): Seg[] => {
  const k = 0.5523;
  const cx = W / 2, y = H * cy, a = W * rx + o, b = H * ry + o * 0.6;
  return [
    [[cx - a, y], [cx - a, y - b * k], [cx - a * k, y - b], [cx, y - b]],
    [[cx, y - b], [cx + a * k, y - b], [cx + a, y - b * k], [cx + a, y]],
    [[cx + a, y], [cx + a, y + b * k], [cx + a * k, y + b], [cx, y + b]],
    [[cx, y + b], [cx - a * k, y + b], [cx - a, y + b * k], [cx - a, y]],
  ];
};

/* ------------------------------------------------------------------ type */

/**
 * Rack-focus headline: each word resolves out of deep focus (blur, rise, wide tracking → tight), one
 * after another. Plain words are brushed silver with a glint that travels the line; highlighted words
 * are moving chrome.
 */
const Focus: React.FC<{ text: string; highlight?: string; size: number; start?: number; align?: "left" | "center"; weight?: number; step?: number; dur?: number; sweep?: number }> = ({ text, highlight, size, start = 0, align = "center", weight = 600, step = 4, dur = 30, sweep }) => {
  const f = useCurrentFrame();
  const P = usePal();
  const sw = sweep ?? start + 40;
  return (
    <Words
      text={text}
      highlight={highlight}
      align={align}
      gap="0.25em"
      style={{ ...disp(size, weight), color: FG }}
      render={(w) => {
        const s = start + w.i * step;
        const p = tween(f, [s, s + dur], [0, 1], EASE.expoOut);
        const motion: React.CSSProperties = {
          display: "inline-block",
          opacity: Math.min(1, p * 1.6),
          filter: p < 0.995 ? `blur(${((1 - p) * size * 0.16).toFixed(2)}px)` : undefined,
          transform: `translateY(${((1 - p) * 0.3).toFixed(3)}em) scale(${(1.06 - 0.06 * p).toFixed(4)})`,
          letterSpacing: `${(-0.045 + (1 - p) * 0.16).toFixed(4)}em`,
          paddingBottom: "0.08em",
          marginBottom: "-0.08em",
        };
        if (w.hl) {
          return <span style={{ ...motion, ...clip(chrome(P)), backgroundSize: "300% 100%", backgroundPosition: chromePos(f - s), paddingRight: "0.04em", marginRight: "-0.04em" }}>{w.w}</span>;
        }
        // a glint that crosses each word in turn, so it reads as one sweep along the line
        const g = tween(f, [sw + w.i * 3, sw + w.i * 3 + 16], [-30, 130], (t) => t);
        const glint = `linear-gradient(104deg, transparent ${g - 14}%, rgba(255,255,255,1) ${g}%, transparent ${g + 14}%)`;
        return <span style={{ ...motion, ...clip(`${glint}, linear-gradient(180deg, #FFFFFF 0%, #F1F1F4 46%, #A7AAB5 100%)`) }}>{w.w}</span>;
      }}
    />
  );
};

/** Small caps label with a hairline that draws in before it. */
const Kicker: React.FC<{ text: string; start?: number; size?: number; align?: "left" | "center" }> = ({ text, start = 0, size = 20, align = "center" }) => {
  const f = useCurrentFrame();
  const P = usePal();
  const line = tween(f, [start, start + 22], [0, 1], EASE.expoOut);
  const p = tween(f, [start + 6, start + 30], [0, 1], EASE.expoOut);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.9, justifyContent: align === "center" ? "center" : "flex-start" }}>
      <div style={{ width: size * 2.6 * line, height: 1, background: `linear-gradient(90deg, transparent, ${P.pearl})`, opacity: 0.8 }} />
      <div style={{ ...label(size), opacity: p, letterSpacing: `${0.26 + (1 - p) * 0.3}em`, filter: p < 0.99 ? `blur(${(1 - p) * 6}px)` : undefined }}>{text}</div>
      {align === "center" ? <div style={{ width: size * 2.6 * line, height: 1, background: `linear-gradient(270deg, transparent, ${P.pearl})`, opacity: 0.8 }} /> : null}
    </div>
  );
};

/* ------------------------------------------------------------------ glass */

const glass = (r: number, tint = 0.06): React.CSSProperties => ({
  borderRadius: r,
  background: `linear-gradient(145deg, rgba(255,255,255,${tint + 0.06}) 0%, rgba(255,255,255,${tint * 0.35}) 48%, rgba(255,255,255,${tint}) 100%)`,
  border: "1px solid rgba(255,255,255,.13)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.26), inset 0 -1px 0 rgba(255,255,255,.04), 0 30px 80px rgba(0,0,0,.45)",
  backdropFilter: "blur(26px) saturate(150%)",
  WebkitBackdropFilter: "blur(26px) saturate(150%)",
});
/** A soft specular band crossing a glass surface; `x` in percent. */
const Sheen: React.FC<{ x: number; r?: number; strength?: number }> = ({ x, r = 0, strength = 0.14 }) => (
  <div style={{ position: "absolute", inset: 0, borderRadius: r, pointerEvents: "none", background: `linear-gradient(112deg, transparent ${x - 16}%, rgba(255,255,255,${strength}) ${x}%, transparent ${x + 16}%)` }} />
);

/* ----------------------------------------------------------------- device */

/**
 * Graphite device with a glass edge. The screen is `w` wide and keeps the film's aspect; children are
 * drawn at screen size. Ambient light under it, a soft reflection on the floor below.
 */
const Device: React.FC<{ w: number; screen: (sw: number, sh: number) => React.ReactNode; glare?: number; reflect?: boolean; ratio?: number; bg?: string }> = ({ w, screen, glare = 50, reflect = true, ratio, bg = "#000" }) => {
  const { width: W, height: H } = useVideoConfig();
  const P = usePal();
  const b = Math.max(6, Math.round(w * 0.011));
  const R = Math.round(w * 0.026);
  const sw = w - 2 * b;
  const sh = Math.round(sw * (ratio ?? H / W));
  const h = sh + 2 * b;
  const slab = (content: React.ReactNode) => (
    <div style={{ width: w, height: h, borderRadius: R, padding: b, boxSizing: "border-box", background: "linear-gradient(155deg, #5a5e69 0%, #1d1e24 16%, #0c0d11 58%, #2a2c34 100%)", boxShadow: "0 0 0 1px rgba(255,255,255,.12), inset 0 1px 0 rgba(255,255,255,.42), inset 0 -1px 0 rgba(255,255,255,.1)" }}>
      <div style={{ position: "relative", width: sw, height: sh, borderRadius: R - b, overflow: "hidden", background: bg, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.8)" }}>
        {content}
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `linear-gradient(118deg, transparent ${glare - 22}%, rgba(255,255,255,.075) ${glare}%, transparent ${glare + 14}%)` }} />
      </div>
    </div>
  );
  return (
    <div style={{ position: "relative", width: w, height: h }}>
      {/* ambient light and contact shadow */}
      <div style={{ position: "absolute", left: -w * 0.25, right: -w * 0.25, top: -h * 0.2, bottom: -h * 0.35, background: `radial-gradient(50% 50% at 50% 55%, ${alpha(P.a, 0.34)}, transparent 70%)`, pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: w * 0.06, right: w * 0.06, top: h * 0.96, height: h * 0.12, background: "radial-gradient(50% 50% at 50% 30%, rgba(0,0,0,.85), transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "relative", boxShadow: "0 60px 140px rgba(0,0,0,.55)", borderRadius: R }}>{slab(screen(sw, sh))}</div>
      {reflect ? (
        <div style={{ position: "absolute", left: 0, top: h + Math.max(4, h * 0.012), width: w, height: h * 0.42, overflow: "hidden", opacity: 0.32, maskImage: "linear-gradient(180deg, rgba(0,0,0,.9), transparent 75%)", WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,.9), transparent 75%)", pointerEvents: "none" }}>
          <div style={{ transform: "scaleY(-1)", transformOrigin: `50% ${h / 2}px`, filter: "blur(2px)" }}>{slab(<div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${alpha(P.a, 0.25)}, rgba(255,255,255,.06))` }} />)}</div>
        </div>
      ) : null}
    </div>
  );
};

/** Device screens are lit: the product UI renders in its light theme inside the dark world. */
const Lit: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const t = useTheme();
  const v = useMemo(() => ({ ...t, brand: { ...t.brand, paper: "#FFFFFF", ink: "#0B0B0C", accent: tune(t.brand.accent, 0.7, 0.56) } }), [t]);
  return <ThemeContext.Provider value={v}>{children}</ThemeContext.Provider>;
};

/** Screen content drawn at film size, scaled down into the device screen. */
const Fit: React.FC<{ sw: number; children: React.ReactNode }> = ({ sw, children }) => {
  const { width: W, height: H } = useVideoConfig();
  return <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${sw / W})`, transformOrigin: "0 0" }}>{children}</div>;
};

/* ------------------------------------------------------------------ orb */

/** An iridescent sphere of light with a precision ring and a moving point on it. */
const Orb: React.FC<{ size: number; y?: string; k?: number }> = ({ size, y = "50%", k = 1 }) => {
  const f = useCurrentFrame();
  const P = usePal();
  const rot = f * 0.9;
  const breathe = 1 + 0.035 * Math.sin(f / 28);
  const ring = size * 1.32;
  const ang = f / 26;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: "50%", top: y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: "50%", background: `conic-gradient(from ${rot}deg, ${P.a}, ${P.b}, ${P.pearl}, ${P.c}, ${P.a})`, filter: `blur(${size * 0.11}px)`, opacity: 0.5 * k, transform: `scale(${breathe})` }} />
      <div style={{ position: "absolute", left: "50%", top: y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: "50%", background: `radial-gradient(circle at 50% 50%, ${alpha(BG, 0.72)} 0%, ${alpha(BG, 0.3)} 45%, transparent 70%)` }} />
      <div style={{ position: "absolute", left: "50%", top: y, width: ring, height: ring * 0.32, marginLeft: -ring / 2, marginTop: -ring * 0.16, borderRadius: "50%", border: `1px solid rgba(255,255,255,${0.1 * k})`, transform: `rotate(${-8 + 2 * Math.sin(f / 60)}deg)` }}>
        <div style={{ position: "absolute", left: `${50 + 50 * Math.cos(ang)}%`, top: `${50 + 50 * Math.sin(ang)}%`, width: 8, height: 8, margin: -4, borderRadius: 8, background: "#fff", boxShadow: `0 0 14px 4px ${P.pearl}`, opacity: k * (0.5 + 0.5 * Math.max(0, Math.sin(ang))) }} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { spec } = useTpl();
  const foot = hasFootage(scene, spec.footage);
  const world = tween(f, [6, 56], [0, 1], EASE.cubicInOut);
  const size = fitSize(scene.headline, W * (landscape ? 0.8 : 0.86), 0.5, landscape ? 172 : portrait ? 124 : 116);
  const push = 1 + 0.045 * tween(f, [0, D], [0, 1], (t) => t);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ opacity: world, transform: `scale(${1.08 - 0.08 * world})` }}>
        {foot ? (
          <div style={{ opacity: 0.45 }}>
            <FootageBg scene={scene} blur={22} dim={0.55} push={0.05} />
          </div>
        ) : null}
        <Aurora k={foot ? 0.8 : 1} />
      </AbsoluteFill>
      <Ribbon id="hook" path={sCurve} start={0} dur={46} tail={0.5} />
      <Ribbon id="hook2" path={sCurve2} start={9} dur={46} tail={0.4} strands={3} opacity={0.75} />
      {/* a slower, fainter pass behind the settled headline keeps the hold alive */}
      <Ribbon id="hook3" path={sCurve} start={70} dur={70} tail={0.36} strands={3} opacity={0.32} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: portrait ? 44 : 36, padding: `0 ${W * 0.07}px`, transform: `scale(${push})` }}>
        {scene.kicker ? <Kicker text={scene.kicker} start={20} size={portrait ? 24 : 20} /> : null}
        <Focus text={scene.headline} highlight={scene.highlight} size={size} start={26} step={5} dur={34} sweep={64} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const size = fitSize(scene.headline, W * (landscape ? 0.74 : 0.84), 0.5, landscape ? 128 : portrait ? 104 : 98);
  const orb = tween(f, [0, 40], [0, 1], EASE.cubicOut);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Aurora k={0.55} seed={2} />
      <AbsoluteFill style={{ transform: `scale(${(0.9 + 0.1 * orb) * (1 + 0.04 * (f / D))})` }}>
        <Orb size={Math.min(W, H) * (portrait ? 0.7 : 0.62)} k={orb} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 34, padding: `0 ${W * 0.07}px` }}>
        {scene.kicker ? <Kicker text={scene.kicker} start={2} size={portrait ? 22 : 19} /> : null}
        <Focus text={scene.headline} highlight={scene.highlight} size={size} start={4} step={4} dur={30} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* --------------------------------------------------------------- product */

/** Caption over a product shot: index, hairline, kicker, then the line itself. */
const Caption: React.FC<{ scene: Scene; n: number; size: number; align?: "left" | "center" }> = ({ scene, n, size, align = "center" }) => {
  const f = useCurrentFrame();
  const p = tween(f, [4, 26], [0, 1], EASE.expoOut);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: p }}>
        <span style={{ ...label(size * 0.36), color: FG, letterSpacing: "0.12em", fontVariantNumeric: "tabular-nums" }}>{String(n).padStart(2, "0")}</span>
        <span style={{ width: 34 * p, height: 1, background: FAINT }} />
        <span style={{ ...label(size * 0.36) }}>{scene.kicker || "Feature"}</span>
      </div>
      {scene.headline ? <Focus text={scene.headline.replace(/\n/g, " ")} highlight={scene.highlight} size={size} start={8} step={3} dur={26} align={align} sweep={40} /> : null}
    </div>
  );
};

const useCamera = (dir: number) => {
  const f = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const e = tween(f, [0, 54], [0, 1], EASE.expoOut);
  const t = tween(f, [0, D], [0, 1], (x) => x);
  return {
    e,
    t,
    yaw: dir * (-20 * (1 - e) - 6 + 9 * t),
    pitch: 18 * (1 - e) + 6 - 3 * t,
    scale: (0.84 + 0.16 * e) * (1 + 0.04 * t),
    glare: 20 + 60 * t + 10 * (1 - e),
  };
};

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { index } = useTpl();
  const dir = index % 2 ? 1 : -1;
  const cam = useCamera(dir);
  const k = landscape ? 0.64 : portrait ? 0.8 : 0.74;
  const w = W * k;
  const capSize = landscape ? 56 : portrait ? 62 : 54;
  const top = landscape ? H * 0.075 : H * 0.07;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transform: `translateX(${(-cam.yaw * 4).toFixed(1)}px) scale(1.1)` }}>
        <Aurora k={0.85} y={66} seed={index} />
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top, padding: `0 ${W * 0.06}px` }}>
        <Caption scene={scene} n={index} size={capSize} />
      </div>
      <AbsoluteFill style={{ perspective: 2600, alignItems: "center", justifyContent: "center", paddingTop: landscape ? H * 0.22 : H * 0.12 }}>
        <div style={{ transform: `translateY(${((1 - cam.e) * H * 0.08).toFixed(1)}px) rotateX(${cam.pitch.toFixed(3)}deg) rotateY(${cam.yaw.toFixed(3)}deg) scale(${cam.scale.toFixed(4)})`, opacity: Math.min(1, cam.e * 1.8) }}>
          <Device w={w} glare={cam.glare} bg={SCREEN} screen={(sw) => (
            <Lit>
              <Fit sw={sw}>{children}</Fit>
            </Lit>
          )} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- split */

const Split: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { index } = useTpl();
  const P = usePal();
  const cam = useCamera(1);
  const items = (scene.items ?? []).slice(0, 3);
  const dw = landscape ? W * 0.5 : W * 0.8;
  const size = landscape ? 84 : portrait ? 88 : 74;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transform: `translateX(${(-cam.yaw * 4).toFixed(1)}px) scale(1.1)` }}>
        <Aurora k={0.8} y={60} seed={index + 5} />
      </AbsoluteFill>
      <AbsoluteFill style={{ perspective: 2400 }}>
        <div style={{ position: "absolute", left: landscape ? W * 0.45 : (W - dw) / 2, top: landscape ? H * 0.2 : H * 0.52, transform: `rotateX(${(cam.pitch * 0.7).toFixed(3)}deg) rotateY(${(landscape ? -cam.yaw * 0.9 - 4 : cam.yaw * 0.4).toFixed(3)}deg) scale(${cam.scale.toFixed(4)})`, transformOrigin: "50% 50%", opacity: Math.min(1, cam.e * 1.8) }}>
          <Device w={dw} glare={cam.glare} ratio={landscape ? undefined : 0.78} screen={(sw, sh) => (
            <Lit>
              <ShotBox scene={scene} w={sw} h={sh} />
            </Lit>
          )} />
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: W * 0.07, top: landscape ? 0 : H * 0.09, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.36 : W * 0.86, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28 }}>
        {scene.kicker ? <Kicker text={scene.kicker} start={2} size={portrait ? 22 : 18} align="left" /> : null}
        <Focus text={scene.headline} highlight={scene.highlight} size={size} start={6} step={4} dur={28} align="left" />
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 10 }}>
          {items.map((it, i) => {
            const s = 26 + i * 7;
            const p = tween(f, [s, s + 26], [0, 1], EASE.expoOut);
            return (
              <div key={i} style={{ ...glass(16, 0.05), position: "relative", display: "flex", alignItems: "center", gap: 18, padding: portrait ? "20px 24px" : "16px 22px", opacity: p, transform: `translateX(${((1 - p) * -24).toFixed(1)}px)`, filter: p < 0.99 ? `blur(${(1 - p) * 8}px)` : undefined, width: "fit-content" }}>
                <svg width={30} height={30} viewBox="0 0 26 26">
                  <defs>
                    <linearGradient id={`ck${i}`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor={P.pearl} />
                      <stop offset="1" stopColor={P.a} />
                    </linearGradient>
                  </defs>
                  <circle cx={13} cy={13} r={12} fill="none" stroke={`url(#ck${i})`} strokeWidth={1.4} />
                  <path d="M7.5 13.5l3.6 3.4 7.4-7.8" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - tween(f, [s + 8, s + 22], [0, 1], EASE.cubicOut)} />
                </svg>
                <span style={{ fontFamily: F.display, fontWeight: 500, fontSize: portrait ? 32 : 28, letterSpacing: "-0.015em", color: FG }}>{it.title}</span>
                <Sheen x={tween(f, [s + 20, s + 50], [-20, 120], (t) => t)} r={16} strength={0.1} />
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- stats */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const P = usePal();
  const items = (scene.items ?? []).slice(0, 3);
  const n = Math.max(1, items.length);
  const gap = landscape ? 28 : 22;
  const cw = landscape ? (W * 0.8 - gap * (n - 1)) / n : W * 0.8;
  const ch = landscape ? H * 0.4 : portrait ? H * 0.17 : H * 0.2;
  const drift = 1 + 0.035 * (f / D);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Aurora k={0.7} y={62} seed={7} />
      <Orb size={Math.min(W, H) * 0.9} y="58%" k={0.45} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: landscape ? 56 : 44, transform: `scale(${drift})` }}>
        {scene.headline ? <Focus text={scene.headline} highlight={scene.highlight} size={landscape ? 62 : portrait ? 64 : 56} start={0} step={3} dur={26} /> : null}
        <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", gap, perspective: 2000 }}>
          {items.map((it, i) => {
            const s = 10 + i * 8;
            const p = tween(f, [s, s + 34], [0, 1], EASE.expoOut);
            const v = it.value ?? it.title;
            const num = Math.min(ch * (landscape ? 0.42 : 0.5), (cw * 0.8) / Math.max(2.4, v.length * 0.56));
            const float = Math.sin(f / 36 + i * 1.9) * 6;
            const sheen = ((f - s - 30 + i * 10) % 110) / 110;
            return (
              <div key={i} style={{ ...glass(28, 0.055), position: "relative", width: cw, height: ch, padding: landscape ? "34px 36px" : "26px 32px", boxSizing: "border-box", display: "flex", flexDirection: landscape ? "column" : "row", justifyContent: "space-between", alignItems: landscape ? "flex-start" : "center", opacity: p, transform: `translateY(${((1 - p) * 40 + float).toFixed(1)}px) rotateX(${((1 - p) * 18).toFixed(2)}deg)`, filter: p < 0.99 ? `blur(${(1 - p) * 10}px)` : undefined, overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 7, background: i === 0 ? P.a : P.pearl, boxShadow: `0 0 12px ${i === 0 ? P.a : P.pearl}` }} />
                  <span style={{ ...label(portrait ? 21 : 18), letterSpacing: "0.2em" }}>{it.value ? it.title : "metric"}</span>
                </div>
                <div style={{ ...disp(num, 300), letterSpacing: "-0.05em", lineHeight: 0.9, paddingBottom: "0.06em", ...clip(i === 0 ? `linear-gradient(100deg, #FFFFFF 0%, ${P.pearl} 28%, ${P.b} 58%, ${P.a} 80%, ${P.pearl} 100%)` : "linear-gradient(180deg, #FFFFFF 0%, #EDEDF1 50%, #9EA2AE 100%)"), backgroundSize: i === 0 ? "220% 100%" : undefined, backgroundPosition: i === 0 ? chromePos(f) : undefined }}>
                  {it.value ? <CountUp value={it.value} start={s} dur={48} /> : it.title}
                </div>
                {f > s + 30 ? <Sheen x={sheen * 180 - 40} r={28} strength={0.09} /> : null}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ end / logo */

const LogoMoment: React.FC<{ scene: Scene; end?: boolean }> = ({ scene, end }) => {
  const f = useCurrentFrame();
  const { width: W, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const P = usePal();
  const logo = tween(f, [14, 46], [0, 1], EASE.expoOut);
  const sub = end ? scene.headline : scene.headline || brand.tagline;
  const cta = tween(f, [44, 70], [0, 1], EASE.expoOut);
  const beam = f * 2.4;
  const ls = landscape ? 104 : portrait ? 96 : 88;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.04 * (f / D)})` }}>
        <Aurora k={0.75} y={52} seed={11} />
      </AbsoluteFill>
      <Ribbon id="end" path={loop(landscape ? 0.36 : 0.42, landscape ? 0.3 : 0.22, 0.48)} start={0} dur={58} hold strands={4} opacity={0.75 - 0.4 * tween(f, [60, 120], [0, 1])} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: portrait ? 44 : 34, padding: `0 ${W * 0.08}px` }}>
        <div style={{ filter: logo < 0.99 ? `blur(${(1 - logo) * 16}px)` : undefined, opacity: logo, transform: `scale(${1.08 - 0.08 * logo})`, letterSpacing: 0 }}>
          <Logo size={ls} color={FG} font={F.display} weight={600} tracking={`${-0.045 + (1 - logo) * 0.2}em`} p={logo} />
        </div>
        {sub ? <Focus text={sub} highlight={scene.highlight} size={landscape ? 46 : portrait ? 48 : 42} start={26} step={4} dur={28} weight={500} /> : null}
        {end ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: cta, transform: `translateY(${((1 - cta) * 16).toFixed(1)}px)`, filter: cta < 0.99 ? `blur(${(1 - cta) * 8}px)` : undefined }}>
            <div style={{ padding: 1.5, borderRadius: 999, background: `conic-gradient(from ${beam}deg, rgba(255,255,255,.14) 0deg, rgba(255,255,255,.14) 250deg, ${P.pearl} 300deg, ${P.a} 330deg, rgba(255,255,255,.14) 360deg)`, boxShadow: `0 0 40px ${alpha(P.a, 0.25)}` }}>
              <div style={{ position: "relative", borderRadius: 999, padding: portrait ? "22px 44px" : "18px 38px", background: "linear-gradient(180deg, rgba(28,30,38,.96), rgba(12,13,18,.96))", fontFamily: F.display, fontWeight: 600, fontSize: portrait ? 32 : 28, letterSpacing: "-0.01em", color: FG, overflow: "hidden" }}>
                {brand.cta} <span style={{ marginLeft: 6, opacity: 0.7 }}>→</span>
                <Sheen x={tween(f, [70, 100], [-20, 130], (t) => t)} r={999} strength={0.12} />
              </div>
            </div>
            <div style={{ ...label(portrait ? 20 : 17), letterSpacing: "0.22em", color: DIM }}>{cleanUrl(brand.url)}</div>
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- overlay */

const Overlay: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <Vignette strength={0.42} />
    <Grain opacity={0.045} />
  </AbsoluteFill>
);

export const signature: TemplateDef = {
  id: "signature",
  fonts: { display: F.display, text: F.display },
  palette: (b) => {
    const accent = tune(b.accent, 0.86, 0.64);
    return brandWith(b, { paper: BG, ink: FG, accent, onAccent: onColor(accent) });
  },
  productField: (b) => fieldFor(SCREEN, "#0B0B0C", tune(b.accent, 0.7, 0.56)),
  Hook,
  Title,
  Stats,
  End: (p) => <LogoMoment {...p} end />,
  Wordmark: (p) => <LogoMoment {...p} />,
  Split,
  Product,
  backdrop: () => BG,
  Overlay,
  transitions: { push: "glass", wipe: "glass", zoom: "depth", fade: "bloom" },
  transitionColors: (b) => [pal(b.accent).pearl, BG],
};
