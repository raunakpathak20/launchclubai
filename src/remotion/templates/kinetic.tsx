/**
 * KINETIC — the hype cut. Poster type, hard cuts on the beat, zero dead frames.
 * Opener: the hook fires one word per beat, full-frame, on alternating ink/brand fields, then locks up
 * into a justified poster with a ticker running underneath.
 * Type: Anton (condensed, all caps) with Archivo for labels. Edit: whip pans, colour-bar wipes, punch-ins.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import type { Scene } from "../types";
import { F, FootageBg, Grain, Logo, ShotBox, balance, beatPulse, brandWith, cleanUrl, fieldFor, hasFootage, onColor, splitWords, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const INK = "#0B0B0B";
const BONE = "#F2EFE8";
const EM = 0.46; // Anton average advance

/** Justified poster: every line set to the same width; words slam in. */
const Lockup: React.FC<{ text: string; highlight?: string; maxW: number; maxSize: number; start?: number; color?: string; hlColor?: string; align?: "left" | "center" }> = ({ text, highlight, maxW, maxSize, start = 0, color = BONE, hlColor, align = "center" }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  const { lines } = splitWords(balance(text.toUpperCase(), 3), highlight?.toUpperCase());
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", gap: maxSize * 0.04 }}>
      {lines.map((ws, li) => {
        const chars = ws.map((w) => w.w).join(" ").length;
        const size = Math.min(maxSize, maxW / (chars * EM));
        return (
          <div key={li} style={{ display: "flex", gap: "0.18em", fontFamily: F.anton, fontSize: size, lineHeight: 0.9, letterSpacing: "0.005em" }}>
            {ws.map((w) => {
              const st = start + w.i * 2.5;
              const p = tween(f, [st, st + 9], [0, 1], EASE.expoOut);
              return (
                <span key={w.i} style={{ display: "inline-block", color: w.hl ? hlColor ?? brand.accent : color, transform: `scale(${1.45 - 0.45 * p})`, opacity: p > 0.02 ? 1 : 0, filter: p < 0.9 ? `blur(${(1 - p) * 8}px)` : undefined }}>
                  {w.w}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

/** A ticker band: repeating words sliding past. */
const Ticker: React.FC<{ text: string; bg: string; fg: string; y: number; speed?: number; tilt?: number }> = ({ text, bg, fg, y, speed = 6, tilt = 0 }) => {
  const f = useCurrentFrame();
  const { width: W } = useVideoConfig();
  const unit = `${text.toUpperCase()}  ✦  `;
  const row = unit.repeat(Math.ceil((W * 2.4) / (unit.length * 26)) + 2);
  return (
    <div style={{ position: "absolute", left: -60, right: -60, top: y, height: 74, background: bg, overflow: "hidden", transform: `rotate(${tilt}deg)`, display: "flex", alignItems: "center" }}>
      <div style={{ whiteSpace: "pre", fontFamily: F.anton, fontSize: 46, color: fg, transform: `translateX(${-((f * speed) % (unit.length * 26))}px)`, letterSpacing: "0.02em" }}>{row}</div>
    </div>
  );
};

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { spec } = useTpl();
  const { lines, count } = splitWords(scene.headline.toUpperCase(), scene.highlight?.toUpperCase());
  const words = lines.flat();
  // group into at most 6 flashes, ~one per beat (9 frames keeps it under 3.5 changes a second)
  const groups: string[][] = [];
  const per = Math.ceil(count / 6);
  for (let i = 0; i < words.length; i += per) groups.push(words.slice(i, i + per).map((w) => w.w));
  const STEP = 9;
  const barrageEnd = groups.length * STEP;
  const gi = Math.floor(f / STEP);
  const maxW = W * (landscape ? 0.84 : 0.88);
  const foot = hasFootage(scene, spec.footage);
  if (f < barrageEnd) {
    const g = groups[gi];
    const word = g.join(" ");
    const onAccent = gi % 2 === 1;
    const bg = onAccent ? brand.accent : INK;
    const local = f - gi * STEP;
    const size = Math.min(H * (landscape ? 0.7 : 0.36), maxW / (word.length * EM));
    const s = 1.12 - 0.12 * EASE.expoOut(Math.min(1, local / 6));
    return (
      <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center" }}>
        {foot && !onAccent ? <FootageBg scene={scene} blur={4} dim={0.78} push={0.02} /> : null}
        <div style={{ fontFamily: F.anton, fontSize: size, lineHeight: 0.9, color: onAccent ? onColor(brand.accent) : BONE, transform: `scale(${s})`, whiteSpace: "nowrap" }}>{word}</div>
        <Grain opacity={0.07} />
      </AbsoluteFill>
    );
  }
  const lf = f - barrageEnd;
  return (
    <AbsoluteFill style={{ background: INK }}>
      {foot ? <FootageBg scene={scene} blur={8} dim={0.8} /> : null}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${1 + 0.02 * beatPulse(lf, 15, 4)})` }}>
        <Lockup text={scene.headline} highlight={scene.highlight} maxW={maxW} maxSize={H * (landscape ? 0.3 : 0.16)} start={barrageEnd} />
      </AbsoluteFill>
      <Ticker text={scene.kicker || `${brand.name} is here`} bg={brand.accent} fg={onColor(brand.accent)} y={H - (portrait ? 260 : 130)} tilt={-2} />
      <Grain opacity={0.07} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape } = useLayout();
  const { brand } = useTheme();
  const { index } = useTpl();
  const inverse = index % 2 === 1;
  const bg = inverse ? brand.accent : INK;
  const fg = inverse ? onColor(brand.accent) : BONE;
  return (
    <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center", gap: 30, flexDirection: "column" }}>
      {scene.kicker ? <div style={{ fontFamily: F.archivo, fontWeight: 800, fontStretch: "125%", fontSize: 30, letterSpacing: "0.2em", textTransform: "uppercase", color: fg, opacity: tween(f, [0, 8], [0, 0.8]) }}>{scene.kicker}</div> : null}
      <div style={{ transform: `scale(${1 + 0.015 * beatPulse(f, 15, 4)})` }}>
        <Lockup text={scene.headline} highlight={scene.highlight} maxW={W * (landscape ? 0.82 : 0.88)} maxSize={H * (landscape ? 0.28 : 0.15)} color={fg} hlColor={inverse ? INK : brand.accent} />
      </div>
      <Grain opacity={0.07} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { brand } = useTheme();
  const { portrait } = useLayout();
  const p = tween(f, [0, 10], [0, 1], EASE.expoOut);
  const back = (scene.headline || brand.name).toUpperCase().replace(/\n/g, " ");
  const unit = `${back} — `;
  const capP = tween(f, [8, 20], [0, 1], EASE.expoOut);
  return (
    <AbsoluteFill style={{ background: INK, overflow: "hidden" }}>
      {/* giant outlined words drifting behind the product */}
      <div style={{ position: "absolute", top: H * 0.5 - H * 0.28, left: 0, whiteSpace: "nowrap", fontFamily: F.anton, fontSize: H * 0.56, lineHeight: 1, color: "transparent", WebkitTextStroke: `2px ${brand.accent}`, opacity: 0.35, transform: `translateX(${-((f * 5) % (unit.length * H * 0.26))}px)` }}>{unit.repeat(4)}</div>
      <AbsoluteFill style={{ transform: `scale(${(1.14 - 0.14 * p) * (1 + 0.012 * beatPulse(f, 15, 4))})`, filter: p < 0.95 ? `blur(${(1 - p) * 10}px)` : undefined }}>{children}</AbsoluteFill>
      {scene.headline ? (
        <div style={{ position: "absolute", left: portrait ? 50 : 70, bottom: portrait ? H * 0.1 : 60, overflow: "hidden" }}>
          <div style={{ background: brand.accent, color: onColor(brand.accent), fontFamily: F.anton, fontSize: portrait ? 64 : 58, padding: "10px 22px 6px", textTransform: "uppercase", transform: `translateX(${(1 - capP) * -105}%)` }}>{scene.headline.replace(/\n/g, " ")}</div>
        </div>
      ) : null}
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- split */

const Split: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const box = landscape ? { x: W * 0.46, y: H * 0.12, w: W * 0.5, h: H * 0.76 } : { x: W * 0.05, y: H * (portrait ? 0.44 : 0.48), w: W * 0.9, h: H * (portrait ? 0.48 : 0.46) };
  const p = tween(f, [0, 10], [0, 1], EASE.expoOut);
  return (
    <AbsoluteFill style={{ background: INK }}>
      <div style={{ position: "absolute", left: box.x + 16, top: box.y + 16, width: box.w, height: box.h, background: brand.accent }} />
      <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, overflow: "hidden", transform: `translateX(${(1 - p) * 120}px)`, border: `3px solid ${BONE}` }}>
        <ShotBox scene={scene} w={box.w} h={box.h} />
      </div>
      <div style={{ position: "absolute", left: landscape ? W * 0.05 : W * 0.06, top: landscape ? 0 : H * 0.07, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.37 : W * 0.88, display: "flex", flexDirection: "column", justifyContent: "center", gap: 24 }}>
        <Lockup text={scene.headline} highlight={scene.highlight} maxW={landscape ? W * 0.37 : W * 0.88} maxSize={landscape ? 170 : 150} align="left" />
        {(scene.items ?? []).slice(0, 3).map((it, i) => {
          const q = tween(f, [14 + i * 5, 24 + i * 5], [0, 1], EASE.expoOut);
          return (
            <div key={i} style={{ fontFamily: F.archivo, fontWeight: 700, fontSize: 30, color: BONE, textTransform: "uppercase", letterSpacing: "0.04em", opacity: q, transform: `translateX(${(1 - q) * -30}px)` }}>
              <span style={{ color: brand.accent }}>→ </span>
              {it.title}
            </div>
          );
        })}
      </div>
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- stats */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape } = useLayout();
  const { brand } = useTheme();
  const items = (scene.items ?? []).slice(0, 3);
  if (!items.length) return <Title scene={scene} />;
  // one number per segment, hard cuts between them
  const seg = Math.floor(D / items.length);
  const i = Math.min(items.length - 1, Math.floor(f / seg));
  const lf = f - i * seg;
  const it = items[i];
  const val = it.value ?? it.title;
  const bg = i % 2 ? brand.accent : INK;
  const fg = i % 2 ? onColor(brand.accent) : BONE;
  const size = Math.min(H * (landscape ? 0.62 : 0.3), (W * 0.86) / (val.length * 0.52));
  return (
    <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10 }}>
      <div style={{ fontFamily: F.anton, fontSize: size, lineHeight: 0.92, color: fg, transform: `scale(${1.08 - 0.08 * tween(lf, [0, 8], [0, 1])})` }}>{it.value ? <CountUp value={it.value} start={i * seg} dur={Math.min(24, seg - 6)} /> : val}</div>
      {it.value ? <div style={{ background: fg, color: bg, fontFamily: F.archivo, fontWeight: 800, fontSize: 36, padding: "10px 22px", textTransform: "uppercase", letterSpacing: "0.06em", opacity: tween(lf, [6, 12], [0, 1]) }}>{it.title}</div> : null}
      <Grain opacity={0.07} />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- end / logo */

const LogoMoment: React.FC<{ scene: Scene; end?: boolean }> = ({ scene, end }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const p = tween(f, [0, 10], [0, 1], EASE.expoOut);
  const stamp = tween(f, [18, 28], [0, 1], EASE.backOut);
  const line = end ? scene.headline : brand.tagline;
  return (
    <AbsoluteFill style={{ background: INK, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: portrait ? 60 : 44 }}>
      <div style={{ transform: `scale(${1.3 - 0.3 * p})`, opacity: p }}>
        <Logo size={landscape ? 120 : 110} color={BONE} font={F.anton} weight={400} tracking="0.01em" upper />
      </div>
      {line ? <Lockup text={line} highlight={scene.highlight} maxW={W * (landscape ? 0.7 : 0.86)} maxSize={landscape ? 130 : 120} start={8} /> : null}
      {end ? (
        <div style={{ transform: `rotate(-4deg) scale(${stamp})`, background: brand.accent, color: onColor(brand.accent), fontFamily: F.anton, fontSize: 56, padding: "14px 34px 8px", textTransform: "uppercase" }}>
          {brand.cta} →
        </div>
      ) : null}
      {end ? <div style={{ fontFamily: F.archivo, fontWeight: 700, fontSize: 28, letterSpacing: "0.1em", color: "rgba(242,239,232,.6)", textTransform: "uppercase" }}>{cleanUrl(brand.url)}</div> : null}
      <Ticker text={`${brand.name} ✦ ${brand.cta}`} bg={brand.accent} fg={onColor(brand.accent)} y={H - (portrait ? 220 : 100)} speed={7} tilt={2} />
      <Grain opacity={0.07} />
    </AbsoluteFill>
  );
};

export const kinetic: TemplateDef = {
  id: "kinetic",
  fonts: { display: F.anton, text: F.archivo },
  palette: (b) => {
    const accent = tune(b.accent, 0.92, 0.56);
    return brandWith(b, { paper: INK, ink: BONE, accent, onAccent: onColor(accent) });
  },
  productField: (b) => fieldFor(INK, BONE, b.accent),
  Hook,
  Title,
  Stats,
  End: (p) => <LogoMoment {...p} end />,
  Wordmark: (p) => <LogoMoment {...p} />,
  Split,
  Product,
  backdrop: (b, scene, i) => (scene.type === "title" && i % 2 === 1 ? b.accent : INK),
  transitions: { push: "whip", wipe: "blocks", zoom: "punch", fade: "flash" },
  transitionColors: (b) => [b.accent, BONE],
};
