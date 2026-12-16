/**
 * CINEMA — the trailer. Letterbox bars, film grain, dust in a beam of light, anamorphic flares.
 * Opener: "<brand> presents" in wide-tracked caps, a blue-white flare streaks the frame, and the
 * headline tracks in from wide to tight in expanded caps, the key word in serif italic.
 * Type: Hubot Sans (expanded) + Instrument Serif italic. Product: slow 3D orbit in a dark room.
 * Edit: flares and slow dips, like a teaser cut.
 */
import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import type { Scene } from "../types";
import { F, FootageBg, Glow, Grain, Logo, ShotBox, Vignette, Words, brandWith, cleanUrl, fieldFor, fitSize, hasFootage, onColor, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const BG = "#050506";
const FG = "#ECE9E2";
const DIM = "rgba(236,233,226,.55)";

const capsStyle = (size: number, track: number): React.CSSProperties => ({ fontFamily: F.hubot, fontWeight: 700, fontStretch: "125%", fontSize: size, letterSpacing: `${track}em`, textTransform: "uppercase", lineHeight: 1.04 });

/** Wide caps that track in (letter-spacing closes) and sharpen; the highlight is set in serif italic. */
const Trail: React.FC<{ text: string; highlight?: string; size: number; start?: number; dur?: number }> = ({ text, highlight, size, start = 0, dur = 40 }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  const p = tween(f, [start, start + dur], [0, 1], EASE.cubicOut);
  return (
    <div style={{ opacity: p, filter: `blur(${(1 - p) * 8}px)` }}>
      <Words
        text={text}
        highlight={highlight}
        align="center"
        gap="0.32em"
        style={{ ...capsStyle(size, 0.02 + (1 - p) * 0.3), color: FG }}
        render={(w) =>
          w.hl ? (
            <span style={{ fontFamily: F.serif, fontStretch: "100%", fontStyle: "italic", fontWeight: 400, textTransform: "none", letterSpacing: "-0.01em", fontSize: size * 1.22, lineHeight: 0.8, color: tune(brand.accent, 0.7, 0.72) }}>{w.w}</span>
          ) : (
            <span>{w.w}</span>
          )
        }
      />
    </div>
  );
};

/** Dust motes drifting through a beam of light. */
const Dust: React.FC<{ n?: number; opacity?: number }> = ({ n = 46, opacity = 0.7 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  return (
    <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>
      {Array.from({ length: n }, (_, i) => {
        const x = (random(`dx${i}`) * W + f * (0.2 + random(`dv${i}`) * 0.6)) % W;
        const y = (random(`dy${i}`) * H - f * (0.1 + random(`dw${i}`) * 0.3) + H) % H;
        const s = 1 + random(`ds${i}`) * 3;
        const tw = 0.3 + 0.7 * Math.abs(Math.sin(f / (20 + i) + i));
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: s, background: "#fff", opacity: tw * 0.6, filter: s > 3 ? "blur(1px)" : undefined }} />;
      })}
    </AbsoluteFill>
  );
};

/** Horizontal anamorphic flare crossing the frame. */
const Flare: React.FC<{ at: number; dur?: number; y?: number }> = ({ at, dur = 30, y = 0.5 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { brand } = useTheme();
  const p = tween(f, [at, at + dur], [0, 1], EASE.cubicInOut);
  const k = Math.sin(Math.PI * p);
  if (p <= 0 || p >= 1) return null;
  const c = tune(brand.accent, 0.9, 0.7);
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: -W * 0.3 + p * W * 0.6, top: H * y - 2, width: W, height: 4, background: `linear-gradient(90deg, transparent, ${c} 30%, #fff 50%, ${c} 70%, transparent)`, opacity: k, filter: "blur(1.5px)" }} />
      <div style={{ position: "absolute", left: -W * 0.3 + p * W * 0.6 + W * 0.5 - 90, top: H * y - 90, width: 180, height: 180, borderRadius: 999, background: `radial-gradient(circle, rgba(255,255,255,.9), ${c}55 40%, transparent 70%)`, opacity: k }} />
      <AbsoluteFill style={{ background: `radial-gradient(70% 14% at ${30 + p * 40}% ${y * 100}%, ${c}, transparent 70%)`, opacity: k * 0.5 }} />
    </AbsoluteFill>
  );
};

const Room: React.FC<{ beam?: boolean }> = ({ beam = true }) => {
  const { brand } = useTheme();
  return (
    <>
      <AbsoluteFill style={{ background: BG }} />
      {beam ? <AbsoluteFill style={{ background: `conic-gradient(from 160deg at 50% -10%, transparent 0deg, rgba(255,255,255,.07) 14deg, transparent 30deg)` }} /> : null}
      <Glow color={tune(brand.accent, 0.6, 0.3)} y="100%" size="70%" opacity={0.5} />
    </>
  );
};

const push = (f: number, D: number, k = 0.06) => 1 + tween(f, [0, D], [0, k], (t) => t);

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { spec } = useTpl();
  const foot = hasFootage(scene, spec.footage);
  const presents = tween(f, [4, 18], [0, 1]) * (1 - tween(f, [30, 40], [0, 1]));
  const size = fitSize(scene.headline.toUpperCase(), W * (landscape ? 0.82 : 0.88), 0.82, landscape ? 120 : portrait ? 90 : 84);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transform: `scale(${push(f, D, 0.08)})` }}>
        {foot ? (
          <div style={{ opacity: tween(f, [36, 70], [0, 0.6]) }}>
            <FootageBg scene={scene} blur={10} dim={0.6} push={0.04} />
          </div>
        ) : null}
        <Room />
        <Dust />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ ...capsStyle(portrait ? 26 : 22, 0.6), fontWeight: 500, color: DIM, opacity: presents, position: "absolute" }}>{brand.name} presents</div>
        {f >= 34 ? (
          <div style={{ padding: `0 ${W * 0.06}px`, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
            <Trail text={scene.headline} highlight={scene.highlight} size={size} start={36} dur={46} />
            {scene.kicker ? <div style={{ ...capsStyle(portrait ? 24 : 20, 0.5), fontWeight: 500, color: DIM, opacity: tween(f, [64, 80], [0, 1]) }}>{scene.kicker}</div> : null}
          </div>
        ) : null}
      </AbsoluteFill>
      <Flare at={26} dur={34} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const size = fitSize(scene.headline.toUpperCase(), W * (landscape ? 0.8 : 0.88), 0.82, landscape ? 104 : portrait ? 80 : 74);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transform: `scale(${push(f, D, 0.05)})` }}>
        <Room />
        <Dust n={30} opacity={0.5} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 28, padding: `0 ${W * 0.06}px` }}>
        {scene.kicker ? <div style={{ ...capsStyle(portrait ? 22 : 18, 0.5), fontWeight: 500, color: DIM, opacity: tween(f, [0, 16], [0, 1]) }}>{scene.kicker}</div> : null}
        <Trail text={scene.headline} highlight={scene.highlight} size={size} start={4} dur={34} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { index } = useTpl();
  const k = landscape ? 0.66 : 0.84;
  const dir = index % 2 ? -1 : 1;
  const t = tween(f, [0, D], [0, 1], (x) => x);
  const p = tween(f, [0, 40], [0, 1], EASE.cubicOut);
  // slow orbit: yaw drifts across the shot, a touch of pitch
  const yaw = dir * (14 - 22 * t);
  const pitch = 8 - 4 * t;
  const cap = tween(f, [18, 40], [0, 1]);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Room />
      <AbsoluteFill style={{ perspective: 2400, alignItems: "center", justifyContent: "center", paddingBottom: landscape ? 60 : 90 }}>
        <div style={{ width: W * k, height: H * k * (landscape ? 1 : 0.92), position: "relative", transform: `rotateY(${yaw}deg) rotateX(${pitch}deg) scale(${0.94 + 0.06 * p})`, opacity: p, borderRadius: 16, overflow: "hidden", boxShadow: "0 60px 160px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.06)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
          {/* moving reflection */}
          <AbsoluteFill style={{ background: `linear-gradient(${100 + yaw * 2}deg, transparent 30%, rgba(255,255,255,.08) 48%, transparent 62%)`, pointerEvents: "none" }} />
        </div>
      </AbsoluteFill>
      <Dust n={22} opacity={0.4} />
      {scene.headline ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: landscape ? Math.max(0, (H - W / 2.39) / 2) + 26 : portrait ? H * 0.09 : H * 0.08, textAlign: "center", opacity: cap, ...capsStyle(portrait ? 26 : 22, 0.34), fontWeight: 600, color: FG, textShadow: "0 2px 20px rgba(0,0,0,.9)" }}>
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
  const { landscape } = useLayout();
  const b = landscape ? { x: W * 0.46, y: H * 0.17, w: W * 0.46, h: H * 0.66 } : { x: W * 0.07, y: H * 0.46, w: W * 0.86, h: H * 0.38 };
  const p = tween(f, [0, 36], [0, 1], EASE.cubicOut);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Room />
      <div style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, perspective: 2000 }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 14, overflow: "hidden", transform: `rotateY(${(landscape ? -10 : 0) * (1 - 0.4 * p)}deg)`, opacity: p, boxShadow: "0 50px 120px rgba(0,0,0,.9)" }}>
          <ShotBox scene={scene} w={b.w} h={b.h} />
        </div>
      </div>
      <div style={{ position: "absolute", left: W * 0.07, top: landscape ? 0 : H * 0.12, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.34 : W * 0.86, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
        <div style={{ textAlign: "left" }}>
          <Words
            text={scene.headline}
            highlight={scene.highlight}
            gap="0.3em"
            style={{ ...capsStyle(landscape ? 56 : 52, 0.04), color: FG }}
            render={(w) => <span style={{ opacity: tween(f, [6 + w.i * 3, 24 + w.i * 3], [0, 1]), fontFamily: w.hl ? F.serif : undefined, fontStyle: w.hl ? "italic" : undefined, textTransform: w.hl ? "none" : undefined, fontStretch: w.hl ? "100%" : undefined, fontWeight: w.hl ? 400 : undefined, fontSize: w.hl ? "1.2em" : undefined, lineHeight: 0.8 }}>{w.w}</span>}
          />
        </div>
        {(scene.items ?? []).slice(0, 3).map((it, i) => (
          <div key={i} style={{ ...capsStyle(20, 0.3), fontWeight: 500, color: DIM, opacity: tween(f, [24 + i * 6, 40 + i * 6], [0, 1]) }}>
            — {it.title}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- stats */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const items = (scene.items ?? []).slice(0, 3);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Room />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: landscape ? 70 : 50 }}>
        {scene.headline ? <Trail text={scene.headline} highlight={scene.highlight} size={landscape ? 56 : 46} start={0} dur={26} /> : null}
        <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", gap: landscape ? 90 : 50, alignItems: "center" }}>
          {items.map((it, i) => {
            const st = 10 + i * 10;
            const p = tween(f, [st, st + 30], [0, 1], EASE.cubicOut);
            const v = it.value ?? it.title;
            const num = Math.min(landscape ? 150 : 130, (W * (landscape ? 0.8 / items.length : 0.84)) / Math.max(3, v.length) / 0.8);
            return (
              <div key={i} style={{ textAlign: "center", opacity: p, filter: `blur(${(1 - p) * 8}px)` }}>
                <div style={{ ...capsStyle(num, 0), color: i === 0 ? tune(brand.accent, 0.7, 0.72) : FG }}>{it.value ? <CountUp value={it.value} start={st} dur={44} /> : it.title}</div>
                <div style={{ ...capsStyle(portrait ? 22 : 18, 0.4), fontWeight: 500, color: DIM, marginTop: 18 }}>{it.value ? it.title : ""}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- end / logo */

const LogoMoment: React.FC<{ scene: Scene; end?: boolean }> = ({ scene, end }) => {
  const f = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const p = tween(f, [8, 40], [0, 1], EASE.cubicOut);
  const sub = end ? scene.headline : scene.headline || brand.tagline;
  const cta = tween(f, [36, 56], [0, 1]);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transform: `scale(${push(f, D, 0.04)})` }}>
        <Room />
        <Dust n={30} opacity={0.5} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40 }}>
        <div style={{ filter: `blur(${(1 - p) * 10}px)`, opacity: p }}>
          <Logo size={landscape ? 96 : 84} color={FG} font={F.hubot} weight={700} tracking="0.08em" upper stretch="125%" p={p} />
        </div>
        {sub ? <Trail text={sub} highlight={scene.highlight} size={landscape ? 44 : portrait ? 40 : 36} start={18} dur={30} /> : null}
        {end ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, opacity: cta }}>
            <div style={{ ...capsStyle(portrait ? 26 : 22, 0.4), fontWeight: 600, color: FG, padding: "18px 36px", border: `1px solid rgba(236,233,226,.4)` }}>{brand.cta}</div>
            <div style={{ ...capsStyle(18, 0.4), fontWeight: 500, color: DIM }}>{cleanUrl(brand.url)}</div>
          </div>
        ) : null}
      </AbsoluteFill>
      <Flare at={4} dur={40} y={0.42} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------- letterbox + grain */

const Overlay: React.FC = () => {
  const { width: W, height: H } = useVideoConfig();
  const { landscape } = useLayout();
  // 2.39:1 inside 16:9; thinner bars on tall frames so the product keeps its room
  const bar = landscape ? Math.max(0, (H - W / 2.39) / 2) : H * 0.06;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Grain opacity={0.12} />
      <Vignette strength={0.5} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: bar, background: "#000" }} />
      <div style={{ position: "absolute", left: 0, bottom: 0, width: W, height: bar, background: "#000" }} />
    </AbsoluteFill>
  );
};

export const cinema: TemplateDef = {
  id: "cinema",
  fonts: { display: F.hubot, text: F.hubot },
  palette: (b) => {
    const accent = tune(b.accent, 0.7, 0.6);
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
  Overlay,
  transitions: { push: "flare", wipe: "dip", zoom: "flare", fade: "dip" },
  transitionColors: (b) => [tune(b.accent, 0.9, 0.7), "#000"],
};
