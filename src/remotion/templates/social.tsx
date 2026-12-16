/**
 * SOCIAL — made for Reels / Shorts / TikTok, 9:16 first. Big bold captions that follow the voice word
 * by word, a progress bar, a brand chip, hard punch-in cuts on the beat. Works with the sound off.
 * Opener: the product fills the frame zoomed and blurred, the hook pops up word by word in huge
 * white type with a colour block on the key word, then the frame punches in.
 * Type: Plus Jakarta Sans ExtraBold. Edit: punches and whips.
 */
import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Mark } from "../core/Mark";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import type { Scene } from "../types";
import { F, FootageBg, Logo, ShotBox, Words, beatPulse, brandWith, cleanUrl, fieldFor, fitSize, hasFootage, onColor, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const BG = "#0C0C0E";
const FG = "#FFFFFF";
const YEL = "#FFE14D";

const stroke = "0 4px 0 rgba(0,0,0,.35), 0 0 24px rgba(0,0,0,.45)";

/** Pop-in caption words: each word scales up from 60% with a spring, the key word on a colour block. */
const Pop: React.FC<{ text: string; highlight?: string; size: number; start?: number; per?: number; align?: "left" | "center"; color?: string }> = ({ text, highlight, size, start = 0, per = 3, align = "center", color = FG }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { brand } = useTheme();
  return (
    <Words
      text={text}
      highlight={highlight}
      align={align}
      gap="0.22em"
      style={{ fontFamily: F.jakarta, fontWeight: 800, fontSize: size, lineHeight: 1.08, letterSpacing: "-0.03em", color }}
      lineStyle={() => ({ rowGap: "0.08em" })}
      render={(w) => {
        const s = spring({ frame: f - start - w.i * per, fps, config: { damping: 12, mass: 0.5, stiffness: 260 } });
        return (
          <span style={{ display: "inline-block", transform: `scale(${0.6 + 0.4 * s})`, opacity: s > 0.02 ? 1 : 0, padding: w.hl ? "0 0.14em" : undefined, borderRadius: "0.14em", background: w.hl ? brand.accent : undefined, color: w.hl ? onColor(brand.accent) : undefined, textShadow: w.hl ? undefined : stroke }}>
            {w.w}
          </span>
        );
      }}
    />
  );
};

const zoomOn = (f: number, at: number) => 1 + 0.08 * Math.exp(-Math.max(0, f - at) / 5) * (f >= at ? 1 : 0);

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { spec } = useTpl();
  const foot = hasFootage(scene, spec.footage);
  const size = fitSize(scene.headline, W * 0.86, 0.56, landscape ? 140 : portrait ? 112 : 100, 56);
  const words = scene.headline.split(/\s+/).filter(Boolean).length;
  const punch = 4 + words * 3 + 6;
  // the backdrop: the product itself, big, blurred, slowly drifting
  const blur = tween(f, [0, punch], [12, 6]);
  const z = 1.35 + tween(f, [0, D], [0, 0.12], (t) => t);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${z * zoomOn(f, punch)})`, filter: `blur(${blur}px) brightness(.8)` }}>
        {foot ? <FootageBg scene={scene} blur={0} dim={0} push={0} /> : scene.ui || scene.shot ? <ShotBox scene={scene} w={W} h={H} zoom={1.6} /> : <AbsoluteFill style={{ background: `radial-gradient(80% 60% at 50% 40%, ${brand.accent}, ${BG})` }} />}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.35), transparent 40%, rgba(0,0,0,.5))" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: portrait ? "flex-start" : "center", paddingTop: portrait ? H * 0.24 : 0, padding: `0 ${W * 0.07}px`, transform: `scale(${zoomOn(f, punch)})` }}>
        <div style={{ paddingTop: portrait ? H * 0.22 : 0 }}>
          {scene.kicker ? (
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 26, opacity: tween(f, [0, 6], [0, 1]) }}>
              <span style={{ fontFamily: F.jakarta, fontWeight: 800, fontSize: portrait ? 34 : 30, padding: "8px 20px", borderRadius: 12, background: YEL, color: "#111", transform: "rotate(-2deg)" }}>{scene.kicker}</span>
            </div>
          ) : null}
          <Pop text={scene.headline} highlight={scene.highlight} size={size} start={4} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { index } = useTpl();
  const bg = index % 2 ? brand.accent : BG;
  const size = fitSize(scene.headline, W * 0.86, 0.56, landscape ? 130 : portrait ? 104 : 96, 52);
  return (
    <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center", padding: `0 ${W * 0.07}px`, transform: `scale(${1 + 0.02 * beatPulse(f)})` }}>
      <div style={{ marginTop: portrait ? -H * 0.08 : 0 }}>
        <Pop text={scene.headline} highlight={index % 2 ? undefined : scene.highlight} size={size} start={0} per={3} />
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { height: H, fps } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const s = spring({ frame: f, fps, config: { damping: 14, mass: 0.6, stiffness: 200 } });
  const label = scene.headline.replace(/\n/g, " ");
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transform: `scale(${1.12 - 0.12 * s})` }}>{children}</AbsoluteFill>
      {label ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: portrait ? H * 0.12 : landscape ? 70 : H * 0.1, display: "flex", justifyContent: "center", opacity: tween(f, [4, 10], [0, 1]) }}>
          <div style={{ fontFamily: F.jakarta, fontWeight: 800, fontSize: portrait ? 44 : 36, padding: "12px 26px", borderRadius: 16, background: "#fff", color: "#111", transform: `rotate(-1.5deg) scale(${0.7 + 0.3 * s})`, boxShadow: "0 10px 30px rgba(0,0,0,.3)", maxWidth: "86%", textAlign: "center" }}>
            {label}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- split */

const Split: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const s = spring({ frame: f, fps, config: { damping: 14, mass: 0.6, stiffness: 200 } });
  const b = landscape ? { x: W * 0.45, y: H * 0.1, w: W * 0.5, h: H * 0.8 } : { x: W * 0.05, y: H * 0.36, w: W * 0.9, h: H * (portrait ? 0.4 : 0.5) };
  return (
    <AbsoluteFill style={{ background: BG }}>
      <div style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, borderRadius: 30, overflow: "hidden", transform: `scale(${0.8 + 0.2 * s})` }}>
        <ShotBox scene={scene} w={b.w} h={b.h} />
      </div>
      <div style={{ position: "absolute", left: W * 0.06, top: landscape ? 0 : H * 0.1, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.36 : W * 0.88, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Pop text={scene.headline} highlight={scene.highlight} size={landscape ? 84 : portrait ? 76 : 66} align={landscape ? "left" : "center"} />
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- stats */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, durationInFrames: D, fps } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const items = (scene.items ?? []).slice(0, 3);
  // one number at a time, each on its own beat
  const seg = Math.max(15, Math.floor(D / Math.max(1, items.length)));
  const i = Math.min(items.length - 1, Math.floor(f / seg));
  const it = items[i];
  if (!it) return <AbsoluteFill style={{ background: BG }} />;
  const lf = f - i * seg;
  const s = spring({ frame: lf, fps, config: { damping: 11, mass: 0.5, stiffness: 240 } });
  const v = it.value ?? it.title;
  const num = Math.min(landscape ? 300 : 260, (W * 0.84) / Math.max(3, v.length) / 0.6);
  return (
    <AbsoluteFill style={{ background: i % 2 ? brand.accent : BG, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 20 }}>
      <div style={{ fontFamily: F.jakarta, fontWeight: 800, fontSize: num, lineHeight: 1, letterSpacing: "-0.05em", color: i % 2 ? onColor(brand.accent) : YEL, transform: `scale(${0.5 + 0.5 * s})`, textShadow: stroke }}>{it.value ? <CountUp value={it.value} start={i * seg} dur={Math.min(24, seg - 4)} /> : it.title}</div>
      <div style={{ fontFamily: F.jakarta, fontWeight: 700, fontSize: portrait ? 46 : 38, color: i % 2 ? onColor(brand.accent) : FG, opacity: tween(lf, [4, 10], [0, 1]) }}>{it.value ? it.title : ""}</div>
      {scene.headline && i === 0 ? <div style={{ position: "absolute", top: portrait ? "16%" : "10%", fontFamily: F.jakarta, fontWeight: 800, fontSize: portrait ? 42 : 34, color: FG, opacity: tween(f, [0, 8], [0, 1]) }}>{scene.headline.replace(/\n/g, " ")}</div> : null}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- end / logo */

const LogoMoment: React.FC<{ scene: Scene; end?: boolean }> = ({ scene, end }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const s = spring({ frame: f - 2, fps, config: { damping: 12, mass: 0.6, stiffness: 200 } });
  const c = spring({ frame: f - 16, fps, config: { damping: 10, mass: 0.6, stiffness: 220 } });
  const press = tween(f, [36, 39], [0, 1]) * (1 - tween(f, [43, 46], [0, 1]));
  const sub = end ? scene.headline : scene.headline || brand.tagline;
  return (
    <AbsoluteFill style={{ background: BG, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 36 }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 40% at 50% 45%, ${tune(brand.accent, 0.8, 0.35)}, transparent 75%)` }} />
      <div style={{ transform: `scale(${s})` }}>
        <Logo size={landscape ? 100 : 92} color={FG} font={F.jakarta} weight={800} p={Math.min(1, s)} />
      </div>
      {sub ? <Pop text={sub} highlight={scene.highlight} size={landscape ? 70 : portrait ? 64 : 56} start={8} /> : null}
      {end ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, transform: `scale(${c})` }}>
          <div style={{ padding: "24px 56px", borderRadius: 999, background: brand.accent, color: onColor(brand.accent), fontFamily: F.jakarta, fontWeight: 800, fontSize: portrait ? 44 : 38, transform: `scale(${1 - press * 0.06})`, boxShadow: `0 16px 50px ${brand.accent}88` }}>{brand.cta}</div>
          <div style={{ fontFamily: F.jakarta, fontWeight: 700, fontSize: portrait ? 32 : 28, color: "rgba(255,255,255,.75)" }}>{cleanUrl(brand.url)}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------- captions + chrome */

type Timed = { w: string; at: number; end: number };

/** Words of every VO line with estimated start frames (by syllable-ish length) or exact ones if given. */
const timeline = (vo: { from: number; len: number; text: string; words?: number[] }[]): Timed[] =>
  vo.flatMap((v) => {
    const ws = v.text.split(/\s+/).filter(Boolean);
    if (v.words && v.words.length === ws.length) return ws.map((w, i) => ({ w, at: v.from + v.words![i], end: i + 1 < ws.length ? v.from + v.words![i + 1] : v.from + v.len }));
    const weight = ws.map((w) => 1.4 + w.replace(/[^\p{L}\p{N}]/gu, "").length);
    const total = weight.reduce((a, b) => a + b, 0) || 1;
    let t = 0;
    return ws.map((w, i) => {
      const at = v.from + (t / total) * v.len;
      t += weight[i];
      return { w, at, end: v.from + (t / total) * v.len };
    });
  });

/** Fixed caption chunks: up to 3 words, never across a sentence break or a pause. */
const chunksOf = (words: Timed[]) => {
  const out: number[][] = [];
  let cur: number[] = [];
  words.forEach((w, i) => {
    const gap = i > 0 && w.at - words[i - 1].end > 8;
    if (cur.length && (cur.length >= 3 || gap)) {
      out.push(cur);
      cur = [];
    }
    cur.push(i);
    if (/[.!?,;:]$/.test(w.w)) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { vo } = useTpl();
  const words = React.useMemo(() => timeline(vo), [vo]);
  const chunks = React.useMemo(() => chunksOf(words), [words]);
  const cur = words.findIndex((w) => f >= w.at && f < w.end);
  const last = [...words.keys()].reverse().find((k) => f >= words[k].at && f < words[k].end + 8);
  const idx = cur >= 0 ? cur : last;
  if (idx === undefined) return null;
  const chunk = chunks.find((c) => c.includes(idx)) ?? [idx];
  const size = landscape ? 64 : portrait ? 76 : 62;
  return (
    <div style={{ position: "absolute", left: W * 0.06, right: W * 0.06, top: portrait ? H * 0.66 : landscape ? H * 0.78 : H * 0.74, display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: "0.34em", fontFamily: F.jakarta, fontWeight: 800, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.02em", textTransform: "uppercase" }}>
      {chunk.map((k) => {
        const on = k === idx;
        const pop = on ? 1 + 0.08 * Math.exp(-Math.max(0, f - words[k].at) / 3) : 1;
        return (
          <span key={k} style={{ display: "inline-block", color: on ? YEL : FG, transform: `scale(${pop})`, textShadow: "0 0 3px #000, 0 4px 0 rgba(0,0,0,.6), 0 0 22px rgba(0,0,0,.6)", WebkitTextStroke: "2px rgba(0,0,0,.55)", paintOrder: "stroke fill" }}>
            {words[k].w.replace(/[,.;:]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { portrait } = useLayout();
  const { brand } = useTheme();
  const top = portrait ? H * 0.045 : 34;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* progress */}
      <div style={{ position: "absolute", left: 0, top: 0, width: W * (f / D), height: 8, background: brand.accent }} />
      {/* brand chip */}
      <div style={{ position: "absolute", left: W * 0.05, top, display: "flex", alignItems: "center", gap: 12, padding: "10px 18px 10px 12px", borderRadius: 999, background: "rgba(0,0,0,.45)", border: "1px solid rgba(255,255,255,.18)", fontFamily: F.jakarta, fontWeight: 800, fontSize: portrait ? 30 : 24, color: FG, opacity: tween(f, [0, 10], [0, 1]) * (1 - tween(f, [D - 60, D - 45], [0, 1])) }}>
        <Mark size={portrait ? 36 : 30} color={FG} />
        {brand.name}
      </div>
      <Captions />
    </AbsoluteFill>
  );
};

export const social: TemplateDef = {
  id: "social",
  fonts: { display: F.jakarta, text: F.jakarta },
  palette: (b) => {
    const accent = tune(b.accent, 0.9, 0.56);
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
  backdrop: (b, scene, i) => (scene.type === "title" && i % 2 ? b.accent : BG),
  transitions: { push: "whip", wipe: "punch", zoom: "punch", fade: "whip" },
  transitionColors: (b) => [b.accent, BG],
};

