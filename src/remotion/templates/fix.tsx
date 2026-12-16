/**
 * FIX — the before/after story. The film opens inside the problem: a pile of windows, tabs and red
 * badges, a counter of hours being lost, everything shaking. The headline cuts through in RGB split,
 * then a glitch snaps everything to a calm, white, ordered world where the product lives.
 * Everything before the first product scene is "before" (dark, red, noisy); everything after is
 * "after" (white, airy, the brand colour). Type: Space Grotesk. Edit: glitch into the fix, then
 * clean slides.
 */
import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import { sceneStarts, type Scene } from "../types";
import { F, Grain, Logo, ShotBox, Words, brandWith, cleanUrl, fieldFor, fitSize, onColor, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const DARK = "#0E0D0F";
const RED = "#FF3B3B";
const WHITE = "#FAFAF8";
const INK = "#111113";
const PRODUCT_TYPES = ["ui", "exploded", "page", "clip", "rebuild", "split"];

/** True while the film is still in the "before" half. */
const useBefore = () => {
  const { spec, index } = useTpl();
  const first = spec.scenes.findIndex((s) => PRODUCT_TYPES.includes(s.type));
  return first < 0 ? index === 0 : index < first;
};

const shake = (f: number, k: number, seed = "s") => ({ x: Math.round((random(`${seed}x${Math.floor(f / 2)}`) - 0.5) * k), y: Math.round((random(`${seed}y${Math.floor(f / 2)}`) - 0.5) * k) });

/** RGB-split headline for the "before" world. */
const Broken: React.FC<{ text: string; highlight?: string; size: number; start?: number; k?: number }> = ({ text, highlight, size, start = 0, k = 1 }) => {
  const f = useCurrentFrame();
  const d = (6 + 4 * Math.sin(f / 3)) * k;
  const layer = (color: string, dx: number) => (
    <div style={{ position: dx ? "absolute" : "relative", inset: 0, transform: `translateX(${Math.round(dx)}px)`, color }}>
      <Words
        text={text}
        highlight={highlight}
        align="center"
        gap="0.22em"
        style={{ fontFamily: F.space, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: "-0.05em" }}
        render={(w) => {
          const p = tween(f, [start + w.i * 2, start + w.i * 2 + 6], [0, 1]);
          return <span style={{ display: "inline-block", opacity: p, color: w.hl && !dx ? RED : undefined }}>{w.w}</span>;
        }}
      />
    </div>
  );
  // colour ghosts sit under the white type (no blend modes: they leave tile seams in Chrome renders)
  return (
    <div style={{ position: "relative" }}>
      <div style={{ visibility: "hidden" }}>{layer("#FFFFFF", 0)}</div>
      {layer("rgba(255,0,64,.85)", -d)}
      {layer("rgba(0,220,255,.8)", d)}
      <div style={{ position: "absolute", inset: 0 }}>{layer("#FFFFFF", 0)}</div>
    </div>
  );
};

/** Calm headline for the "after" world. */
const Calm: React.FC<{ text: string; highlight?: string; size: number; start?: number; align?: "left" | "center" }> = ({ text, highlight, size, start = 0, align = "center" }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  return (
    <Words
      text={text}
      highlight={highlight}
      align={align}
      gap="0.22em"
      style={{ fontFamily: F.space, fontWeight: 600, fontSize: size, lineHeight: 1.02, letterSpacing: "-0.045em", color: INK }}
      render={(w) => {
        const st = start + w.i * 2.2;
        const p = tween(f, [st, st + 20], [0, 1], EASE.expoOut);
        return <span style={{ display: "inline-block", opacity: p, transform: `translateY(${(1 - p) * 0.25}em)`, color: w.hl ? brand.accent : undefined }}>{w.w}</span>;
      }}
    />
  );
};

/* ------------------------------------------------------------ the mess */

const MESS = [
  { t: "Inbox (2,184)", b: 99 },
  { t: "Untitled spreadsheet", b: 12 },
  { t: "final_v7_REAL.pdf", b: 3 },
  { t: "Team chat", b: 47 },
  { t: "Copy of copy of plan", b: 8 },
  { t: "Calendar — 9 conflicts", b: 9 },
  { t: "Tracker (old)", b: 21 },
  { t: "Notes", b: 5 },
  { t: "Invoices — overdue", b: 31 },
  { t: "Reminder: follow up!!", b: 6 },
  { t: "Bank portal — session expired", b: 1 },
  { t: "Re: Re: Fwd: payment?", b: 14 },
  { t: "Budget_2026_final.xlsx", b: 4 },
  { t: "Approvals (pending)", b: 18 },
];

const Mess: React.FC<{ calm: number }> = ({ calm }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape } = useLayout();
  const ww = landscape ? 560 : 460, wh = landscape ? 340 : 290;
  return (
    <AbsoluteFill>
      {MESS.map((m, i) => {
        const appear = tween(f, [i * 1.3, i * 1.3 + 6], [0, 1], EASE.backOut);
        // spread over a 4x4 grid with jitter so the pile covers the whole frame
        const cols = 4, rows = Math.ceil(MESS.length / cols);
        const x = Math.round(((i % cols) + 0.5) * (W / cols) - ww / 2 + (random(`mx${i}`) - 0.5) * W * 0.12);
        const y = Math.round((Math.floor(i / cols) + 0.5) * (H / rows) - wh / 2 + (random(`my${i}`) - 0.5) * H * 0.12);
        const r = (random(`mr${i}`) - 0.5) * 14;
        const j = shake(f, 10 * (1 - calm), `w${i}`);
        // calm: windows fly off to the nearest edge
        const ox = (x + ww / 2 < W / 2 ? -1 : 1) * W * EASE.quintIn(calm);
        return (
          <div key={i} style={{ position: "absolute", left: x + j.x + ox, top: y + j.y, width: ww, height: wh, borderRadius: 14, background: "#1C1B1F", border: "1px solid rgba(255,255,255,.12)", boxShadow: "0 18px 40px rgba(0,0,0,.55)", transform: `rotate(${r}deg) scale(${appear})`, overflow: "hidden" }}>
            <div style={{ height: 44, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", background: "#26252A", fontFamily: F.space, fontSize: 20, color: "rgba(255,255,255,.7)" }}>
              {[RED, "#FFB020", "#2BD46B"].map((c) => (
                <span key={c} style={{ width: 12, height: 12, borderRadius: 9, background: c }} />
              ))}
              <span style={{ marginLeft: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.t}</span>
            </div>
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
              {[0.9, 0.6, 0.75, 0.4].map((k, l) => (
                <div key={l} style={{ height: 14, width: `${k * 100}%`, borderRadius: 6, background: "rgba(255,255,255,.08)" }} />
              ))}
            </div>
            <div style={{ position: "absolute", right: 14, top: 58, minWidth: 46, height: 46, padding: "0 10px", borderRadius: 999, background: RED, color: "#fff", fontFamily: F.space, fontWeight: 700, fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 + 0.12 * Math.max(0, Math.sin((f + i * 5) / 3))})` }}>{m.b}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const before = useBefore();
  const size = fitSize(scene.headline, W * (landscape ? 0.78 : 0.86), 0.56, landscape ? 170 : portrait ? 130 : 118);
  const head = 22;
  // hours-lost counter ticks while the mess piles up
  const hours = Math.floor(tween(f, [0, D * 0.8], [0, 147]));
  const j = shake(f, 6, "h");
  const dark = tween(f, [head - 4, head + 4], [0, 0.62]);
  return (
    <AbsoluteFill style={{ background: DARK, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${j.x}px, ${j.y}px)` }}>
        <Mess calm={0} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(8,7,9,${dark})` }} />
      <AbsoluteFill style={{ background: `radial-gradient(70% 60% at 50% 50%, transparent 40%, rgba(255,40,40,${0.18 + 0.08 * Math.sin(f / 4)}) 100%)` }} />
      {f >= head ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 34, padding: `0 ${W * 0.08}px` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.space, fontWeight: 600, fontSize: portrait ? 32 : 28, color: RED, letterSpacing: "0.06em", textTransform: "uppercase", opacity: tween(f, [head + 4, head + 10], [0, 1]) }}>
            <span style={{ width: 14, height: 14, borderRadius: 9, background: RED, opacity: Math.floor(f / 6) % 2 ? 1 : 0.3 }} />
            {scene.kicker || "Hours lost this week"} · <span style={{ fontVariantNumeric: "tabular-nums" }}>{hours}</span>
          </div>
          <Broken text={scene.headline} highlight={scene.highlight} size={size} start={head} k={before ? 1 : 0.4} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const before = useBefore();
  const size = fitSize(scene.headline, W * (landscape ? 0.76 : 0.86), 0.56, landscape ? 150 : portrait ? 120 : 108);
  if (before) {
    const j = shake(f, 4, "t");
    return (
      <AbsoluteFill style={{ background: DARK, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, padding: `0 ${W * 0.08}px` }}>
        <AbsoluteFill style={{ opacity: 0.35 }}>
          <Mess calm={0} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: "rgba(8,7,9,.75)" }} />
        {scene.kicker ? <div style={{ fontFamily: F.space, fontWeight: 600, fontSize: 28, color: RED, letterSpacing: "0.06em", textTransform: "uppercase", position: "relative" }}>{scene.kicker}</div> : null}
        <div style={{ position: "relative", transform: `translate(${j.x}px, ${j.y}px)` }}>
          <Broken text={scene.headline} highlight={scene.highlight} size={size} start={2} k={0.8} />
        </div>
        </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: WHITE, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, padding: `0 ${W * 0.08}px` }}>
      {scene.kicker ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.space, fontWeight: 600, fontSize: portrait ? 28 : 24, color: brand.accent, letterSpacing: "0.06em", textTransform: "uppercase", opacity: tween(f, [0, 12], [0, 1]) }}>
          <span style={{ width: 22, height: 22, borderRadius: 11, background: brand.accent, color: onColor(brand.accent), fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>✓</span>
          {scene.kicker}
        </div>
      ) : null}
      <Calm text={scene.headline} highlight={scene.highlight} size={size} start={4} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const k = landscape ? 0.86 : 0.9;
  const p = tween(f, [0, 24], [0, 1], EASE.expoOut);
  const cap = tween(f, [12, 28], [0, 1]);
  return (
    <AbsoluteFill style={{ background: WHITE }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 50% at 50% 100%, ${tune(brand.accent, 0.8, 0.9)}, transparent 70%)` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: landscape ? 40 : 90 }}>
        <div style={{ width: W * k, height: H * k * (landscape ? 1 : 0.92), borderRadius: 24, overflow: "hidden", position: "relative", background: "#fff", boxShadow: "0 1px 0 rgba(0,0,0,.04), 0 30px 80px rgba(20,20,40,.12)", border: "1px solid rgba(0,0,0,.06)", opacity: p, transform: `scale(${0.96 + 0.04 * p})` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
        </div>
      </AbsoluteFill>
      {scene.headline ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: landscape ? 22 : portrait ? H * 0.05 : 34, display: "flex", justifyContent: "center", opacity: cap, transform: `translateY(${(1 - cap) * 10}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 24px", borderRadius: 999, background: INK, color: "#fff", fontFamily: F.space, fontWeight: 500, fontSize: portrait ? 32 : 26 }}>
            <span style={{ width: 24, height: 24, borderRadius: 12, background: brand.accent, color: onColor(brand.accent), fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center" }}>✓</span>
            {scene.headline.replace(/\n/g, " ")}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- split: before | after */

const Split: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape } = useLayout();
  const { brand } = useTheme();
  // the "after" world wipes over the leftover mess from right to left, a bright edge leading
  const x = tween(f, [0, 22], [W, 0], EASE.quintInOut);
  const b = landscape ? { x: W * 0.44, y: H * 0.13, w: W * 0.5, h: H * 0.74 } : { x: W * 0.07, y: H * 0.45, w: W * 0.86, h: H * 0.44 };
  return (
    <AbsoluteFill style={{ background: WHITE }}>
      <div style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, borderRadius: 22, overflow: "hidden", boxShadow: "0 30px 80px rgba(20,20,40,.14)", border: "1px solid rgba(0,0,0,.06)" }}>
        <ShotBox scene={scene} w={b.w} h={b.h} />
      </div>
      <div style={{ position: "absolute", left: W * 0.07, top: landscape ? 0 : H * 0.08, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.33 : W * 0.86, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
        <Calm text={scene.headline} highlight={scene.highlight} size={landscape ? 80 : 76} align="left" start={12} />
        {(scene.items ?? []).slice(0, 3).map((it, i) => (
          <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", fontFamily: F.space, fontSize: 28, color: INK, opacity: tween(f, [22 + i * 5, 34 + i * 5], [0, 1]) }}>
            <span style={{ color: brand.accent, fontWeight: 700 }}>✓</span>
            {it.title}
          </div>
        ))}
      </div>
      {x > 1 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: x, height: H, overflow: "hidden", background: DARK }}>
          <div style={{ width: W, height: H, opacity: 0.6 }}>
            <Mess calm={0} />
          </div>
          <div style={{ position: "absolute", right: 0, top: 0, width: 4, height: H, background: brand.accent, boxShadow: `0 0 30px 6px ${brand.accent}` }} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- stats: was → now */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const items = (scene.items ?? []).slice(0, 3);
  return (
    <AbsoluteFill style={{ background: WHITE, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: landscape ? 60 : 44, padding: `0 ${W * 0.07}px` }}>
      {scene.headline ? <Calm text={scene.headline} highlight={scene.highlight} size={landscape ? 72 : 64} /> : null}
      <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", gap: landscape ? 36 : 24, width: "100%" }}>
        {items.map((it, i) => {
          const st = 8 + i * 8;
          const p = tween(f, [st, st + 20], [0, 1], EASE.expoOut);
          const v = it.value ?? it.title;
          const num = Math.min(landscape ? 150 : 130, ((W * (landscape ? 0.86 : 0.86)) / (landscape ? items.length : 1)) / Math.max(3, v.length) / 0.6);
          return (
            <div key={i} style={{ flex: 1, padding: "34px 36px", borderRadius: 24, background: "#fff", border: "1px solid rgba(0,0,0,.07)", boxShadow: "0 20px 50px rgba(20,20,40,.07)", opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
              <div style={{ fontFamily: F.space, fontWeight: 700, fontSize: num, lineHeight: 1, letterSpacing: "-0.05em", color: i === 0 ? brand.accent : INK }}>{it.value ? <CountUp value={it.value} start={st} dur={36} /> : it.title}</div>
              <div style={{ marginTop: 14, fontFamily: F.space, fontSize: portrait ? 28 : 24, color: "rgba(17,17,19,.55)" }}>{it.value ? it.title : ""}</div>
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
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const p = tween(f, [2, 24], [0, 1], EASE.expoOut);
  const cta = tween(f, [24, 40], [0, 1]);
  const sub = end ? scene.headline : scene.headline || brand.tagline;
  return (
    <AbsoluteFill style={{ background: WHITE, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40 }}>
      <Logo size={landscape ? 110 : 96} color={INK} font={F.space} weight={700} p={p} />
      {sub ? <Calm text={sub} highlight={scene.highlight} size={landscape ? 66 : portrait ? 60 : 54} start={10} /> : null}
      {end ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: cta, transform: `translateY(${(1 - cta) * 12}px)` }}>
          <div style={{ padding: "20px 44px", borderRadius: 14, background: brand.accent, color: onColor(brand.accent), fontFamily: F.space, fontWeight: 600, fontSize: portrait ? 36 : 32 }}>{brand.cta} →</div>
          <div style={{ fontFamily: F.space, fontSize: 26, color: "rgba(17,17,19,.5)" }}>{cleanUrl(brand.url)}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Film grain over the "before" half only (inside scenes it shows tile seams in Chrome). */
const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const { spec } = useTpl();
  const first = spec.scenes.findIndex((s) => PRODUCT_TYPES.includes(s.type));
  const until = first > 0 ? sceneStarts(spec)[first] + 8 : 0;
  if (f >= until) return null;
  return <Grain opacity={0.1} />;
};

export const fix: TemplateDef = {
  id: "fix",
  fonts: { display: F.space, text: F.space },
  palette: (b) => {
    const accent = tune(b.accent, 0.8, 0.5);
    return brandWith(b, { paper: WHITE, ink: INK, accent, onAccent: onColor(accent) });
  },
  productField: (b) => fieldFor(WHITE, INK, b.accent),
  Hook,
  Title,
  Stats,
  End: (p) => <LogoMoment {...p} end />,
  Wordmark: (p) => <LogoMoment {...p} />,
  Split,
  Product,
  Overlay,
  backdrop: (b, scene, i, spec) => {
    const first = spec.scenes.findIndex((s) => PRODUCT_TYPES.includes(s.type));
    return (first < 0 ? i === 0 : i < first) ? DARK : WHITE;
  },
  transitions: { push: "slideBlur", wipe: "glitch", zoom: "glitch", fade: "rise" },
  transitionColors: () => [WHITE, DARK],
};
