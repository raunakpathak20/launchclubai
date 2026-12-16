/**
 * NEON — the developer-tool launch. Near-black, a drifting dot grid, mono type, one electric colour.
 * Opener: a command palette opens, the hook is typed as a query, results stream in, ⏎ is pressed and
 * a beam of light expands into the headline with a shimmer.
 * Type: Geist + JetBrains Mono. Product: border beam running around a tilted window. Edit: light beams.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import type { Scene } from "../types";
import { DotGrid, F, Glow, Logo, ShotBox, Words, brandWith, cleanUrl, fieldFor, fitSize, lerp, onColor, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const BG = "#07080A";
const FG = "#EDEEF0";
const DIM = "rgba(237,238,240,.5)";
const LINE = "rgba(255,255,255,.09)";

const clipText = (bg: string): React.CSSProperties => ({ backgroundImage: bg, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" });
const grad = (a: string) => `linear-gradient(92deg, ${tune(a, 0.95, 0.72)} 0%, ${a} 45%, ${tune(a, 0.9, 0.82)} 100%)`;
const steel = "linear-gradient(180deg, #FFFFFF 10%, #B9BCC4 100%)";

/** Headline: words come up through a mask with a shimmer passing across the highlight. */
const Head: React.FC<{ text: string; highlight?: string; size: number; start?: number; align?: "left" | "center" }> = ({ text, highlight, size, start = 0, align = "center" }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  const sh = ((f - start) * 2.4) % 260 - 80;
  return (
    <Words
      text={text}
      highlight={highlight}
      align={align}
      gap="0.24em"
      style={{ fontFamily: F.geist, fontWeight: 640, fontSize: size, lineHeight: 1.04, letterSpacing: "-0.045em" }}
      lineStyle={() => ({ overflow: "hidden", paddingBottom: "0.08em" })}
      render={(w) => {
        const st = start + w.i * 2.5;
        const p = tween(f, [st, st + 22], [0, 1], EASE.expoOut);
        const fill = w.hl ? `linear-gradient(100deg, transparent ${sh - 12}%, rgba(255,255,255,.9) ${sh}%, transparent ${sh + 12}%), ${grad(brand.accent)}` : steel;
        return <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 100}%)`, ...clipText(fill) }}>{w.w}</span>;
      }}
    />
  );
};

const Tag: React.FC<{ text?: string; start?: number; size?: number }> = ({ text, start = 0, size = 22 }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  if (!text) return null;
  const p = tween(f, [start, start + 16], [0, 1]);
  const n = Math.floor(tween(f, [start, start + 20], [0, text.length]));
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "10px 18px", borderRadius: 999, border: `1px solid ${LINE}`, background: "rgba(255,255,255,.03)", opacity: p, fontFamily: F.mono, fontSize: size, color: DIM, letterSpacing: "0.02em" }}>
      <span style={{ width: 8, height: 8, borderRadius: 9, background: brand.accent, boxShadow: `0 0 12px ${brand.accent}` }} />
      {text.slice(0, n).toLowerCase()}
    </div>
  );
};

const Backdrop: React.FC<{ glowY?: string }> = ({ glowY = "40%" }) => {
  const { brand } = useTheme();
  return (
    <>
      <AbsoluteFill style={{ background: BG }} />
      <DotGrid color="rgba(255,255,255,.13)" gap={32} />
      <Glow color={brand.accent} y={glowY} size="50%" opacity={0.13} />
    </>
  );
};

const Key: React.FC<{ label: string; pressed: number; size?: number }> = ({ label, pressed, size = 64 }) => {
  const { brand } = useTheme();
  return (
    <div
      style={{
        minWidth: size,
        height: size,
        padding: "0 18px",
        borderRadius: size * 0.22,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.mono,
        fontWeight: 600,
        fontSize: size * 0.4,
        color: pressed > 0.5 ? onColor(brand.accent) : FG,
        background: pressed > 0.5 ? brand.accent : "linear-gradient(180deg,#1c1e23,#121317)",
        border: `1px solid ${pressed > 0.5 ? brand.accent : "rgba(255,255,255,.14)"}`,
        boxShadow: pressed > 0.5 ? `0 0 40px ${brand.accent}, inset 0 -2px 0 rgba(0,0,0,.2)` : "inset 0 -4px 0 rgba(0,0,0,.5), 0 10px 30px rgba(0,0,0,.6)",
        transform: `translateY(${pressed * 4}px)`,
      }}
    >
      {label}
    </div>
  );
};

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const q = (scene.kicker || scene.headline).replace(/\n/g, " ");
  const query = q.length > 42 ? q.slice(0, 42).replace(/\s+\S*$/, "") : q;
  // timeline (frames)
  const open = tween(f, [0, 12], [0, 1], EASE.expoOut);
  const typed = Math.floor(tween(f, [8, 8 + Math.min(26, query.length * 0.9)], [0, query.length]));
  const typeEnd = 8 + Math.min(26, query.length * 0.9);
  const rows = [`${brand.name.toLowerCase()} — run`, "open docs", "copy install command"];
  const press = tween(f, [typeEnd + 14, typeEnd + 17], [0, 1]) * (1 - tween(f, [typeEnd + 21, typeEnd + 24], [0, 1]));
  const hit = typeEnd + 18;
  const collapse = tween(f, [hit, hit + 10], [0, 1], EASE.quintIn);
  const beam = tween(f, [hit + 6, hit + 20], [0, 1], EASE.expoOut);
  const beamOut = tween(f, [hit + 18, hit + 34], [1, 0]);
  const palW = Math.min(W * (landscape ? 0.6 : 0.88), 1180);
  // slow camera push on the palette so the opener never sits still
  const push = 1 + 0.07 * tween(f, [0, hit], [0, 1], EASE.cubicOut);
  const size = fitSize(scene.headline, W * (landscape ? 0.8 : 0.86), 0.54, landscape ? 170 : portrait ? 130 : 118);
  const fs = portrait ? 46 : landscape ? 42 : 40;
  return (
    <AbsoluteFill>
      <Backdrop />
      {/* command palette */}
      {collapse < 1 ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${push})` }}>
          <div style={{ width: palW, borderRadius: 22, background: "rgba(16,17,20,.92)", border: "1px solid rgba(255,255,255,.12)", boxShadow: `0 40px 120px rgba(0,0,0,.7), 0 0 0 1px rgba(255,255,255,.02)`, overflow: "hidden", opacity: open * (1 - collapse), transform: `translateY(${(1 - open) * 20}px) scale(${(0.96 + 0.04 * open) * (1 - collapse * 0.5)}, ${(0.96 + 0.04 * open) * (1 - collapse * 0.96)})` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18, padding: `${fs * 0.8}px ${fs}px`, borderBottom: `1px solid ${LINE}`, fontFamily: F.mono, fontSize: fs, color: FG }}>
              <span style={{ color: brand.accent }}>›</span>
              <span>{query.slice(0, typed)}</span>
              <span style={{ width: 3, height: fs * 1.1, background: brand.accent, opacity: Math.floor(f / 8) % 2 || typed < query.length ? 1 : 0 }} />
            </div>
            {rows.map((r, i) => {
              const a = tween(f, [typeEnd - 6 + i * 3, typeEnd + i * 3], [0, 1]);
              const sel = i === 0;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: `${fs * 0.55}px ${fs}px`, fontFamily: F.geist, fontSize: fs * 0.82, color: sel ? FG : DIM, background: sel ? "rgba(255,255,255,.05)" : undefined, opacity: a, transform: `translateY(${(1 - a) * 8}px)` }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <span style={{ width: fs, height: fs, borderRadius: fs * 0.26, background: sel ? brand.accent : "rgba(255,255,255,.08)", boxShadow: sel ? `0 0 18px ${brand.accent}` : undefined }} />
                    {r}
                  </span>
                  {sel ? <span style={{ fontFamily: F.mono, fontSize: fs * 0.6, color: DIM }}>⏎</span> : null}
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", top: H / 2 + (portrait ? 330 : 300), opacity: tween(f, [typeEnd + 2, typeEnd + 10], [0, 1]) * (1 - collapse) }}>
            <Key label="⏎ Enter" pressed={press} size={portrait ? 76 : 66} />
          </div>
        </AbsoluteFill>
      ) : null}
      {/* beam */}
      <div style={{ position: "absolute", left: "50%", top: "50%", width: W * beam, height: 2 + 6 * (1 - beam), transform: "translate(-50%,-50%)", opacity: beamOut * (f >= hit ? 1 : 0), background: `linear-gradient(90deg, transparent, ${brand.accent} 20%, #fff 50%, ${brand.accent} 80%, transparent)`, boxShadow: `0 0 40px 8px ${brand.accent}` }} />
      <AbsoluteFill style={{ background: `radial-gradient(40% 20% at 50% 50%, ${brand.accent}, transparent 70%)`, opacity: 0.4 * beam * beamOut, mixBlendMode: "screen" }} />
      {/* headline */}
      {f >= hit + 4 ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, padding: `0 ${W * 0.08}px` }}>
          <Tag text={`${brand.name} · ${scene.kicker ? "launch" : "now live"}`} start={hit + 14} size={portrait ? 26 : 22} />
          <Head text={scene.headline} highlight={scene.highlight} size={size} start={hit + 6} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { width: W } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const size = fitSize(scene.headline, W * (landscape ? 0.78 : 0.86), 0.54, landscape ? 150 : portrait ? 120 : 108);
  return (
    <AbsoluteFill>
      <Backdrop glowY="100%" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, padding: `0 ${W * 0.08}px` }}>
        <Tag text={scene.kicker} size={portrait ? 26 : 22} />
        <Head text={scene.headline} highlight={scene.highlight} size={size} start={4} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

/** A conic "border beam" running around a rounded frame. */
const BeamFrame: React.FC<{ w: number; h: number; r?: number; children: React.ReactNode }> = ({ w, h, r = 26, children }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  const ang = (f * 3) % 360;
  return (
    <div style={{ position: "relative", width: w, height: h, borderRadius: r, padding: 2, background: `conic-gradient(from ${ang}deg, transparent 0deg, transparent 250deg, ${brand.accent} 320deg, #fff 345deg, transparent 360deg), rgba(255,255,255,.1)`, boxShadow: `0 50px 140px rgba(0,0,0,.75), 0 0 80px ${brand.accent}22` }}>
      <div style={{ width: "100%", height: "100%", borderRadius: r - 2, overflow: "hidden", position: "relative", background: BG }}>{children}</div>
    </div>
  );
};

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const p = tween(f, [0, 28], [0, 1], EASE.expoOut);
  const s = landscape ? 0.84 : 0.9;
  const w = W * s, h = H * s * (landscape ? 1 : 0.92);
  const tilt = (1 - p) * 14 + tween(f, [0, D], [0, -3], (t) => t);
  const cap = tween(f, [14, 34], [0, 1]);
  return (
    <AbsoluteFill>
      <Backdrop glowY="80%" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 2200, paddingBottom: landscape ? 50 : 90 }}>
        <div style={{ transform: `rotateX(${tilt}deg) translateY(${(1 - p) * 60}px)`, opacity: Math.min(1, p * 1.6) }}>
          <BeamFrame w={w} h={h}>
            <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${s})`, transformOrigin: "0 0" }}>{children}</div>
          </BeamFrame>
        </div>
      </AbsoluteFill>
      {scene.headline ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: landscape ? 26 : portrait ? H * 0.05 : 40, display: "flex", justifyContent: "center", opacity: cap }}>
          <div style={{ fontFamily: F.mono, fontSize: portrait ? 30 : 24, color: FG, padding: "10px 20px", borderRadius: 10, background: "rgba(10,11,13,.85)", border: `1px solid ${LINE}` }}>
            <span style={{ color: DIM }}>// </span>
            {scene.headline.replace(/\n/g, " ")}
          </div>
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
  const box = landscape ? { x: W * 0.44, y: H * 0.12, w: W * 0.5, h: H * 0.76 } : { x: W * 0.06, y: H * (portrait ? 0.44 : 0.48), w: W * 0.88, h: H * (portrait ? 0.46 : 0.44) };
  const p = tween(f, [4, 30], [0, 1], EASE.expoOut);
  return (
    <AbsoluteFill>
      <Backdrop glowY="70%" />
      <div style={{ position: "absolute", left: box.x, top: box.y, opacity: p, transform: `translateX(${(1 - p) * 40}px)` }}>
        <BeamFrame w={box.w} h={box.h}>
          <ShotBox scene={scene} w={box.w - 4} h={box.h - 4} />
        </BeamFrame>
      </div>
      <div style={{ position: "absolute", left: W * 0.07, top: landscape ? 0 : H * 0.08, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.33 : W * 0.86, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", gap: 26 }}>
        <Tag text={scene.kicker} />
        <Head text={scene.headline} highlight={scene.highlight} size={landscape ? 86 : 80} align="left" />
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {(scene.items ?? []).slice(0, 3).map((it, i) => {
            const q = tween(f, [18 + i * 5, 32 + i * 5], [0, 1]);
            return (
              <div key={i} style={{ fontFamily: F.mono, fontSize: 26, color: DIM, opacity: q }}>
                <span style={{ color: brand.accent }}>✓ </span>
                {it.title}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------- stats: bento */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const items = (scene.items ?? []).slice(0, 3);
  const gw = W * (landscape ? 0.82 : 0.88);
  const gh = H * (landscape ? 0.56 : portrait ? 0.56 : 0.6);
  const cells = landscape
    ? [{ x: 0, y: 0, w: 0.56, h: 1 }, { x: 0.58, y: 0, w: 0.42, h: 0.48 }, { x: 0.58, y: 0.52, w: 0.42, h: 0.48 }]
    : [{ x: 0, y: 0, w: 1, h: 0.42 }, { x: 0, y: 0.45, w: 0.48, h: 0.55 }, { x: 0.52, y: 0.45, w: 0.48, h: 0.55 }];
  return (
    <AbsoluteFill>
      <Backdrop glowY="50%" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 44 }}>
        {scene.headline ? <Head text={scene.headline} highlight={scene.highlight} size={landscape ? 64 : 58} /> : null}
        <div style={{ position: "relative", width: gw, height: gh, transform: `scale(${1 + 0.045 * tween(f, [0, 165], [0, 1])})` }}>
          {items.map((it, i) => {
            const c = cells[i];
            const st = 8 + i * 7;
            const p = tween(f, [st, st + 22], [0, 1], EASE.expoOut);
            const big = i === 0;
            const cw = gw * c.w, ch = gh * c.h;
            const v = it.value ?? it.title;
            const num = Math.min(ch * (big ? 0.46 : 0.42), cw / Math.max(3, v.length) / 0.58);
            return (
              <div key={i} style={{ position: "absolute", left: gw * c.x, top: gh * c.y, width: cw, height: ch, borderRadius: 26, border: `1px solid ${big ? brand.accent + "66" : LINE}`, background: big ? `radial-gradient(80% 90% at ${20 + 60 * (0.5 + 0.5 * Math.sin(f / 22))}% ${10 * Math.sin(f / 31)}%, ${brand.accent}${Math.round(0x26 + 0x14 * (0.5 + 0.5 * Math.sin(f / 13))).toString(16)}, rgba(255,255,255,.02))` : "rgba(255,255,255,.025)", boxShadow: big ? `0 0 ${50 + 30 * Math.sin(f / 13)}px ${brand.accent}22` : undefined, overflow: "hidden", padding: 36, display: "flex", flexDirection: "column", justifyContent: "space-between", opacity: p, transform: `translateY(${(1 - p) * 24}px) scale(${0.97 + 0.03 * p})` }}>
                {/* light sweep across each tile after it lands */}
                <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(105deg, transparent 35%, rgba(255,255,255,.07) 50%, transparent 65%)", transform: `translateX(${lerp(-120, 120, ((f - st - 40 + 200) % 75) / 75)}%)`, opacity: f > st + 40 ? 1 : 0 }} />
                <div style={{ fontFamily: F.mono, fontSize: portrait ? 24 : 20, color: DIM, textTransform: "lowercase" }}>{String(i + 1).padStart(2, "0")} / {it.value ? it.title : "metric"}</div>
                <div style={{ fontFamily: F.geist, fontWeight: 640, fontSize: num, lineHeight: 1, letterSpacing: "-0.05em", ...clipText(big ? grad(brand.accent) : steel) }}>{it.value ? <CountUp value={it.value} start={st} dur={36} /> : it.title}</div>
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
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const p = tween(f, [2, 24], [0, 1], EASE.expoOut);
  const cta = tween(f, [24, 40], [0, 1]);
  const press = tween(f, [44, 47], [0, 1]) * (1 - tween(f, [51, 54], [0, 1]));
  const sub = end ? scene.headline : scene.headline || brand.tagline;
  const cmd = `npx ${brand.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
  return (
    <AbsoluteFill>
      <Backdrop glowY="45%" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40 }}>
        <div style={{ filter: `drop-shadow(0 0 ${30 * p}px ${brand.accent}88)` }}>
          <Logo size={landscape ? 110 : 96} color={FG} font={F.geist} weight={640} p={p} />
        </div>
        {sub ? <Head text={sub} highlight={scene.highlight} size={landscape ? 64 : portrait ? 60 : 54} start={12} /> : null}
        {end ? (
          <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", alignItems: "center", gap: 22, opacity: cta, transform: `translateY(${(1 - cta) * 12}px)` }}>
            <div style={{ fontFamily: F.mono, fontSize: portrait ? 30 : 26, color: FG, padding: "18px 26px", borderRadius: 14, background: "rgba(255,255,255,.04)", border: `1px solid ${LINE}` }}>
              <span style={{ color: brand.accent }}>$ </span>
              {cmd}
            </div>
            <Key label={`${brand.cta} ⏎`} pressed={press} size={portrait ? 74 : 66} />
          </div>
        ) : null}
        {end ? <div style={{ fontFamily: F.mono, fontSize: 22, color: DIM, opacity: cta }}>{cleanUrl(brand.url)}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const { landscape } = useLayout();
  const { brand } = useTheme();
  const { spec } = useTpl();
  const o = tween(f, [10, 30], [0, 0.7]);
  const m = landscape ? 40 : 34;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: F.mono, fontSize: 18, color: "rgba(237,238,240,.42)" }}>
      <div style={{ position: "absolute", left: m, top: m, opacity: o }}>{brand.name.toLowerCase()}@launch:~</div>
      <div style={{ position: "absolute", right: m, top: m, opacity: o }}>v1.0 · {spec.scenes.length} scenes</div>
    </AbsoluteFill>
  );
};

export const neon: TemplateDef = {
  id: "neon",
  fonts: { display: F.geist, text: F.geist, mono: F.mono },
  palette: (b) => {
    const accent = tune(b.accent, 0.85, 0.6);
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
  transitions: { push: "beam", wipe: "beam", zoom: "zoomThrough", fade: "slideBlur" },
  transitionColors: (b) => [b.accent, BG],
};
