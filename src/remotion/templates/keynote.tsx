/**
 * KEYNOTE — the stage-launch look. Pure black, one light, nothing else.
 * Opener: a thread of light draws across the dark and sweeps the headline into being.
 * Type: Mona Sans, heavy and tight, silver-gradient fill, the key phrase lit in the brand colour.
 * Product: floats under a spotlight, tilting up into place. Edit: slow breaths through black.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import type { Scene } from "../types";
import { F, FootageBg, Glow, Logo, ShotBox, Words, brandWith, cleanUrl, fieldFor, fitSize, hasFootage, onColor, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const BG = "#000000";
const FG = "#F5F5F7";

const silver = "linear-gradient(180deg, #FFFFFF 0%, #E4E4EA 55%, #A9A9B3 100%)";
const lit = (a: string) => `linear-gradient(100deg, ${a} 0%, ${tune(a, 0.9, 0.78)} 60%, ${a} 100%)`;
const clipText = (bg: string): React.CSSProperties => ({ backgroundImage: bg, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" });

/** Words drift up out of a soft blur, a few frames apart. */
const Head: React.FC<{ text: string; highlight?: string; size: number; start?: number; align?: "left" | "center"; stagger?: number }> = ({ text, highlight, size, start = 0, align = "center", stagger = 3 }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  return (
    <Words
      text={text}
      highlight={highlight}
      align={align}
      gap="0.22em"
      style={{ fontFamily: F.mona, fontWeight: 720, fontSize: size, lineHeight: 1.02, letterSpacing: "-0.045em" }}
      render={(w) => {
        const p = tween(f, [start + w.i * stagger, start + w.i * stagger + 26], [0, 1], EASE.expoOut);
        return (
          <span style={{ display: "inline-block", opacity: p, filter: `blur(${(1 - p) * 14}px)`, transform: `translateY(${(1 - p) * 0.28}em)`, paddingBottom: "0.06em", ...clipText(w.hl ? lit(brand.accent) : silver) }}>{w.w}</span>
        );
      }}
    />
  );
};

const Kick: React.FC<{ text?: string; start?: number; size?: number }> = ({ text, start = 0, size = 30 }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  if (!text) return null;
  const p = tween(f, [start, start + 24], [0, 1]);
  return <div style={{ fontFamily: F.mona, fontWeight: 600, fontSize: size, letterSpacing: `${0.34 - p * 0.12}em`, textTransform: "uppercase", opacity: p, ...clipText(lit(brand.accent)) }}>{text}</div>;
};

const push = (f: number, D: number, k = 0.05) => 1 + tween(f, [0, D], [0, k], (t) => t);

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { spec } = useTpl();
  const maxW = W * (landscape ? 0.78 : 0.86);
  const size = fitSize(scene.headline, maxW, 0.56, landscape ? 200 : portrait ? 150 : 140);
  // thread of light
  const line = tween(f, [0, 20], [0, 1], EASE.quintOut);
  const lineOut = tween(f, [22, 40], [1, 0]);
  // the sweep: text revealed left→right behind a moving soft edge, a glint riding the edge
  const sweep = tween(f, [14, 50], [-25, 125], EASE.cubicInOut);
  const mask = `linear-gradient(100deg, #000 ${sweep - 18}%, rgba(0,0,0,.35) ${sweep}%, transparent ${sweep + 12}%)`;
  const glint = `linear-gradient(100deg, transparent ${sweep - 6}%, rgba(255,255,255,.95) ${sweep}%, transparent ${sweep + 6}%)`;
  const s = push(f, D, 0.06);
  const foot = hasFootage(scene, spec.footage);
  const text = (fill: (hl: boolean) => string, extra?: React.CSSProperties) => (
    <Words
      text={scene.headline}
      highlight={scene.highlight}
      align="center"
      gap="0.22em"
      style={{ fontFamily: F.mona, fontWeight: 760, fontSize: size, lineHeight: 1.0, letterSpacing: "-0.05em", ...extra }}
      render={(w) => <span style={{ display: "inline-block", paddingBottom: "0.06em", ...clipText(fill(w.hl)) }}>{w.w}</span>}
    />
  );
  return (
    <AbsoluteFill style={{ background: BG }}>
      {foot ? <div style={{ opacity: tween(f, [30, 60], [0, 0.55]) }}><FootageBg scene={scene} blur={18} dim={0.72} /></div> : null}
      <Glow color={brand.accent} y="62%" size="55%" opacity={0.16 * tween(f, [18, 60], [0, 1])} />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: W * 0.7 * line, height: 2, transform: "translate(-50%,-50%)", opacity: lineOut, background: `linear-gradient(90deg, transparent, #fff, transparent)`, boxShadow: `0 0 30px 4px ${brand.accent}` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${s})`, padding: `0 ${(W - maxW) / 2}px`, flexDirection: "column", gap: 34 }}>
        <Kick text={scene.kicker} start={44} size={portrait ? 30 : 28} />
        <div style={{ position: "relative" }}>
          {/* dim ghost so the reveal reads as light falling on type */}
          <div style={{ opacity: tween(f, [8, 20], [0, 0.18]) }}>{text(() => "linear-gradient(#5a5a62,#2a2a30)")}</div>
          <div style={{ position: "absolute", inset: 0, maskImage: mask, WebkitMaskImage: mask }}>{text((hl) => (hl ? lit(brand.accent) : silver))}</div>
          <div style={{ position: "absolute", inset: 0, opacity: sweep < 115 ? 0.9 : 0, mixBlendMode: "screen" }}>{text(() => glint)}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const maxW = W * (landscape ? 0.76 : 0.86);
  const size = fitSize(scene.headline, maxW, 0.55, landscape ? 170 : portrait ? 130 : 124);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Glow color={brand.accent} y="100%" size="70%" opacity={0.14} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, transform: `scale(${push(f, D, 0.04)})` }}>
        <Kick text={scene.kicker} start={0} size={portrait ? 30 : 28} />
        <Head text={scene.headline} highlight={scene.highlight} size={size} start={scene.kicker ? 6 : 0} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { height: H } = useVideoConfig();
  const { brand } = useTheme();
  const { portrait } = useLayout();
  const p = tween(f, [0, 30], [0, 1], EASE.expoOut);
  const cap = tween(f, [16, 40], [0, 1]);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Glow color="rgba(255,255,255,0.10)" y="0%" size="70%" />
      <Glow color={brand.accent} y="96%" size="60%" opacity={0.22} />
      <AbsoluteFill style={{ perspective: 1800 }}>
        <AbsoluteFill style={{ transform: `translateY(${(1 - p) * 90}px) rotateX(${(1 - p) * 16}deg) scale(${0.94 + 0.06 * p})`, opacity: Math.min(1, p * 1.6), transformOrigin: "50% 80%" }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {scene.headline ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: portrait ? H * 0.08 : 54, textAlign: "center", opacity: cap, transform: `translateY(${(1 - cap) * 12}px)`, fontFamily: F.mona, fontWeight: 560, fontSize: portrait ? 40 : 34, letterSpacing: "-0.02em", color: "rgba(245,245,247,.86)" }}>
          {scene.headline.replace(/\n/g, " ")}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- split */

const Split: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const box = landscape ? { x: W * 0.43, y: H * 0.1, w: W * 0.53, h: H * 0.8 } : { x: W * 0.06, y: H * (portrait ? 0.42 : 0.46), w: W * 0.88, h: H * (portrait ? 0.5 : 0.48) };
  const p = tween(f, [4, 34], [0, 1]);
  const size = landscape ? 96 : portrait ? 92 : 76;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Glow color={brand.accent} x={landscape ? "70%" : "50%"} y="70%" size="55%" opacity={0.2} />
      <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 28, overflow: "hidden", border: "1px solid rgba(255,255,255,.12)", boxShadow: "0 40px 120px rgba(0,0,0,.8)", opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
        <ShotBox scene={scene} w={box.w} h={box.h} />
      </div>
      <div style={{ position: "absolute", left: landscape ? W * 0.07 : W * 0.08, top: landscape ? 0 : H * 0.08, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.33 : W * 0.84, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
        <Kick text={scene.kicker} size={26} />
        <Head text={scene.headline} highlight={scene.highlight} size={size} align="left" />
        {(scene.items ?? []).slice(0, 3).map((it, i) => {
          const q = tween(f, [22 + i * 6, 42 + i * 6], [0, 1]);
          return <div key={i} style={{ fontFamily: F.mona, fontSize: 30, fontWeight: 500, color: "rgba(245,245,247,.62)", opacity: q, transform: `translateY(${(1 - q) * 10}px)` }}>{it.title}</div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- stats */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const items = (scene.items ?? []).slice(0, 3);
  const longest = Math.max(...items.map((i) => (i.value ?? i.title).length), 3);
  const num = Math.min(landscape ? 190 : 170, (W * (landscape ? 0.8 / items.length : 0.8)) / (longest * 0.6));
  return (
    <AbsoluteFill style={{ background: BG, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: landscape ? 70 : 50, transform: `scale(${push(f, D, 0.05)})` }}>
      <Glow color={brand.accent} y="50%" size="60%" opacity={0.12 + 0.05 * Math.sin(f / 14)} />
      {scene.headline ? <Head text={scene.headline} highlight={scene.highlight} size={landscape ? 64 : 58} /> : null}
      <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", gap: landscape ? 0 : 46, alignItems: "center" }}>
        {items.map((it, i) => {
          const st = 10 + i * 9;
          const p = tween(f, [st, st + 26], [0, 1]);
          return (
            <div key={i} style={{ padding: landscape ? "0 64px" : 0, borderLeft: landscape && i ? "1px solid rgba(255,255,255,.14)" : undefined, textAlign: "center", opacity: p, filter: `blur(${(1 - p) * 10}px)` }}>
              <div style={{ fontFamily: F.mona, fontWeight: 760, fontSize: num, letterSpacing: "-0.05em", lineHeight: 1, ...clipText(i === 0 ? lit(brand.accent) : silver) }}>
                {it.value ? <CountUp value={it.value} start={st} dur={40} /> : it.title}
              </div>
              <div style={{ marginTop: 18, fontFamily: F.mona, fontSize: portrait ? 30 : 26, fontWeight: 500, color: "rgba(245,245,247,.55)" }}>{it.value ? it.title : ""}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- end / logo */

const LogoMoment: React.FC<{ scene: Scene; end?: boolean }> = ({ scene, end }) => {
  const f = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const p = tween(f, [2, 30], [0, 1]);
  const bloom = tween(f, [0, 30], [0, 1]) * (0.7 + 0.3 * Math.sin(f / 18));
  const sub = end ? scene.headline : scene.headline || brand.tagline;
  const cta = tween(f, [30, 50], [0, 1]);
  return (
    <AbsoluteFill style={{ background: BG, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 44, transform: `scale(${push(f, D, 0.03)})` }}>
      <Glow color={brand.accent} y="44%" size="38%" opacity={0.35 * bloom} />
      <div style={{ filter: `blur(${(1 - p) * 12}px)`, transform: `scale(${0.92 + 0.08 * p})` }}>
        <Logo size={landscape ? 120 : 104} color={FG} font={F.mona} weight={720} p={p} />
      </div>
      {sub ? <Head text={sub} highlight={scene.highlight} size={landscape ? 70 : portrait ? 64 : 58} start={18} /> : null}
      {end ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: cta, transform: `translateY(${(1 - cta) * 14}px)` }}>
          <div style={{ padding: "20px 44px", borderRadius: 999, background: brand.accent, color: onColor(brand.accent), fontFamily: F.mona, fontWeight: 640, fontSize: 32, boxShadow: `0 0 60px ${brand.accent}` }}>{brand.cta}</div>
          <div style={{ fontFamily: F.mona, fontSize: 26, color: "rgba(245,245,247,.5)" }}>{cleanUrl(brand.url)}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const keynote: TemplateDef = {
  id: "keynote",
  fonts: { display: F.mona, text: F.mona },
  palette: (b) => {
    const accent = tune(b.accent, Math.max(0.75, 0.75), 0.62);
    return brandWith(b, { paper: BG, ink: FG, accent, onAccent: onColor(accent) });
  },
  productField: (b) => fieldFor(BG, FG, b.accent),
  Hook,
  Title,
  Stats,
  End: (p) => <LogoMoment {...p} end />,
  Wordmark: (p) => <LogoMoment {...p} />,
  Split,
  Product,
  transitions: { push: "slideBlur", wipe: "dip", zoom: "zoomThrough", fade: "dip" },
  transitionColors: () => [BG, BG],
};
