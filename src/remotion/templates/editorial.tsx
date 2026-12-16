/**
 * EDITORIAL — the magazine feature. Warm paper, a serif with real italics, hairline rules and page
 * furniture that runs through the whole film like an issue of a print magazine.
 * Opener: a rule draws across the page, the headline rises line by line beneath it, an issue stamp turns.
 * Type: Instrument Serif + Hanken Grotesk small caps. Edit: page turns, quiet dissolves.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import { sceneStarts, type Scene } from "../types";
import { F, FootageBg, Grain, Logo, ShotBox, Words, brandWith, cleanUrl, fieldFor, fitSize, hasFootage, onColor, tune, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const PAPER = "#EFEBE3";
const INK = "#161512";
const SOFT = "rgba(22,21,18,.56)";
const RULE = "rgba(22,21,18,.22)";

const caps = (size: number, extra?: React.CSSProperties): React.CSSProperties => ({ fontFamily: F.hanken, fontWeight: 600, fontSize: size, letterSpacing: "0.18em", textTransform: "uppercase", color: SOFT, ...extra });

/** Serif headline: lines rise from behind the baseline; the key phrase is set in italic, in colour. */
const Serif: React.FC<{ text: string; highlight?: string; size: number; start?: number; align?: "left" | "center"; color?: string }> = ({ text, highlight, size, start = 0, align = "left", color = INK }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  return (
    <Words
      text={text}
      highlight={highlight}
      align={align}
      gap="0.2em"
      style={{ fontFamily: F.serif, fontWeight: 400, fontSize: size, lineHeight: 0.98, letterSpacing: "-0.02em", color }}
      lineStyle={() => ({ overflow: "hidden", paddingBottom: "0.08em", marginBottom: "-0.04em" })}
      render={(w) => {
        const st = start + w.line * 6 + w.i * 1.2;
        const p = tween(f, [st, st + 24], [0, 1], EASE.expoOut);
        return <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 105}%)`, fontStyle: w.hl ? "italic" : "normal", color: w.hl ? brand.accent : undefined }}>{w.w}</span>;
      }}
    />
  );
};

const Rule: React.FC<{ start: number; w: number | string; color?: string; thick?: number }> = ({ start, w, color = INK, thick = 2 }) => {
  const f = useCurrentFrame();
  const p = tween(f, [start, start + 22], [0, 1], EASE.quintOut);
  return <div style={{ height: thick, width: w, background: color, transform: `scaleX(${p})`, transformOrigin: "0 50%" }} />;
};

/** A turning issue stamp with text on a circle. */
const Stamp: React.FC<{ text: string; size: number; start: number }> = ({ text, size, start }) => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  const p = tween(f, [start, start + 18], [0, 1], EASE.backOut);
  const r = size / 2 - 14;
  return (
    <div style={{ width: size, height: size, transform: `scale(${p}) rotate(${f * 0.6}deg)`, opacity: Math.min(1, p * 1.5) }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <path id="stamp-c" d={`M ${size / 2},${size / 2} m -${r},0 a ${r},${r} 0 1,1 ${r * 2},0 a ${r},${r} 0 1,1 -${r * 2},0`} />
        </defs>
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={brand.accent} />
        <text fill={onColor(brand.accent)} style={{ fontFamily: F.hanken, fontWeight: 700, fontSize: size * 0.1, letterSpacing: "0.22em", textTransform: "uppercase" }}>
          <textPath href="#stamp-c">{`${text} · ${text} · `}</textPath>
        </text>
        <text x="50%" y="56%" textAnchor="middle" fill={onColor(brand.accent)} style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: size * 0.3 }}>
          N°1
        </text>
      </svg>
    </div>
  );
};

const pad = (landscape: boolean, portrait: boolean) => (landscape ? 140 : portrait ? 84 : 90);

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { spec } = useTpl();
  const foot = hasFootage(scene, spec.footage) && landscape;
  const P = pad(landscape, portrait);
  const textW = foot ? W * 0.5 : W - P * 2;
  const lines = scene.headline.split("\n").length;
  const size = Math.min(fitSize(scene.headline, textW, 0.42, landscape ? (foot ? 150 : 190) : portrait ? 150 : 130), (H * (portrait ? 0.42 : 0.46)) / lines);
  const plate = tween(f, [20, 50], [0, 1], EASE.expoOut);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <div style={{ position: "absolute", left: P, top: H * (portrait ? 0.24 : 0.2), width: textW, display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ ...caps(portrait ? 26 : 22), opacity: tween(f, [2, 16], [0, 1]) }}>{scene.kicker || `Introducing ${brand.name}`}</div>
        <Rule start={4} w="100%" />
        <div style={{ marginTop: 14 }}>
          <Serif text={scene.headline} highlight={scene.highlight} size={size} start={12} />
        </div>
      </div>
      {foot ? (
        <div style={{ position: "absolute", right: P, top: H * 0.2, width: W * 0.3, height: H * 0.58, opacity: plate, transform: `translateY(${(1 - plate) * 30}px)` }}>
          <div style={{ position: "absolute", inset: 0, overflow: "hidden", border: `1px solid ${RULE}` }}>
            <FootageBg scene={scene} blur={0} dim={0.04} push={0.06} />
          </div>
          <div style={{ position: "absolute", top: "100%", marginTop: 14, ...caps(16), letterSpacing: "0.14em" }}>Fig. 1 — {brand.name}</div>
        </div>
      ) : null}
      <div style={{ position: "absolute", right: P - 10, bottom: portrait ? H * 0.12 : 70 }}>
        <Stamp text={`${brand.name} launch edition`} size={portrait ? 210 : 180} start={34} />
      </div>
      <div style={{ position: "absolute", left: P, bottom: portrait ? H * 0.14 : 96, display: "flex", alignItems: "center", gap: 16, opacity: tween(f, [40, 56], [0, 1]) }}>
        <div style={{ width: 40, height: 1.5, background: INK }} />
        <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: portrait ? 38 : 32, color: INK }}>a short film by {brand.name}</div>
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { index } = useTpl();
  const P = pad(landscape, portrait);
  const size = fitSize(scene.headline, W - P * 2 - (landscape ? 240 : 0), 0.42, landscape ? 170 : portrait ? 140 : 120);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <div style={{ position: "absolute", left: P, right: P, top: 0, bottom: 0, display: "flex", flexDirection: landscape ? "row" : "column", alignItems: landscape ? "center" : "flex-start", justifyContent: landscape ? undefined : "center", gap: landscape ? 70 : 40 }}>
        <div style={{ fontFamily: F.serif, fontSize: landscape ? 220 : 160, lineHeight: 0.8, color: "transparent", WebkitTextStroke: `1.5px ${INK}`, opacity: tween(f, [0, 20], [0, 0.9]) }}>{String(index + 1).padStart(2, "0")}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, flex: 1 }}>
          {scene.kicker ? <div style={{ ...caps(22), opacity: tween(f, [4, 16], [0, 1]) }}>{scene.kicker}</div> : null}
          <Rule start={2} w="100%" color={RULE} thick={1.5} />
          <Serif text={scene.headline} highlight={scene.highlight} size={size} start={6} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { index } = useTpl();
  const s = landscape ? 0.8 : 0.86;
  const p = tween(f, [0, 30], [0, 1], EASE.expoOut);
  const cap = tween(f, [14, 34], [0, 1]);
  const plateH = H * s;
  const top = (H - plateH) / 2 - (landscape ? 26 : 50);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <div style={{ position: "absolute", left: (W - W * s) / 2, top, width: W * s, height: plateH, overflow: "hidden", border: `1px solid ${RULE}`, background: "#E7E2D8", opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${s})`, transformOrigin: "0 0" }}>{children}</div>
      </div>
      <div style={{ position: "absolute", left: (W - W * s) / 2, top: top + plateH + 18, right: (W - W * s) / 2, display: "flex", alignItems: "baseline", gap: 18, opacity: cap }}>
        <span style={caps(portrait ? 20 : 17)}>Fig. {index + 1}</span>
        <span style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: portrait ? 36 : 30, color: INK }}>{scene.headline ? scene.headline.replace(/\n/g, " ") : ""}</span>
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- split */

const Split: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const P = pad(landscape, portrait);
  const box = landscape ? { x: W * 0.48, y: H * 0.14, w: W * 0.52 - P, h: H * 0.72 } : { x: P, y: H * (portrait ? 0.46 : 0.5), w: W - P * 2, h: H * (portrait ? 0.4 : 0.36) };
  const p = tween(f, [4, 32], [0, 1]);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, overflow: "hidden", border: `1px solid ${RULE}`, opacity: p }}>
        <ShotBox scene={scene} w={box.w} h={box.h} />
      </div>
      <div style={{ position: "absolute", left: P, top: landscape ? 0 : H * 0.12, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.36 : W - P * 2, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22 }}>
        {scene.kicker ? <div style={caps(20)}>{scene.kicker}</div> : null}
        <Serif text={scene.headline} highlight={scene.highlight} size={landscape ? 110 : 100} />
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column" }}>
          {(scene.items ?? []).slice(0, 3).map((it, i) => {
            const q = tween(f, [18 + i * 6, 36 + i * 6], [0, 1]);
            return (
              <div key={i} style={{ display: "flex", gap: 18, alignItems: "baseline", padding: "14px 0", borderTop: `1px solid ${RULE}`, opacity: q }}>
                <span style={caps(16)}>{String(i + 1).padStart(2, "0")}</span>
                <span style={{ fontFamily: F.hanken, fontSize: 30, fontWeight: 500, color: INK }}>{it.title}</span>
              </div>
            );
          })}
        </div>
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
  const P = pad(landscape, portrait);
  const items = (scene.items ?? []).slice(0, 3);
  return (
    <AbsoluteFill style={{ background: PAPER, padding: `0 ${P}px`, justifyContent: "center", gap: 50 }}>
      {scene.headline ? <Serif text={scene.headline} highlight={scene.highlight} size={landscape ? 84 : 76} /> : null}
      <div style={{ display: "flex", flexDirection: landscape ? "row" : "column" }}>
        {items.map((it, i) => {
          const st = 8 + i * 8;
          const p = tween(f, [st, st + 24], [0, 1]);
          return (
            <div key={i} style={{ flex: 1, padding: landscape ? "26px 30px 0 0" : "22px 0", borderTop: `1.5px solid ${INK}`, marginRight: landscape ? 30 : 0, opacity: p, transform: `translateY(${(1 - p) * 18}px)` }}>
              <div style={{ fontFamily: F.serif, fontSize: landscape ? Math.min(180, (W - P * 2) / items.length / Math.max(3, (it.value ?? "").length) / 0.48) : 150, lineHeight: 1, color: i === 0 ? brand.accent : INK }}>{it.value ? <CountUp value={it.value} start={st} dur={40} /> : it.title}</div>
              <div style={{ ...caps(portrait ? 22 : 18), marginTop: 14 }}>{it.value ? it.title : ""}</div>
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
  const p = tween(f, [4, 28], [0, 1]);
  const cta = tween(f, [30, 50], [0, 1]);
  const line = end ? scene.headline : brand.tagline;
  return (
    <AbsoluteFill style={{ background: PAPER, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40 }}>
      {line ? <Serif text={line} highlight={scene.highlight} size={landscape ? 120 : portrait ? 104 : 96} align="center" /> : null}
      <div style={{ width: 80, height: 1.5, background: INK, transform: `scaleX(${p})` }} />
      <div style={{ opacity: p }}>
        <Logo size={landscape ? 64 : 60} color={INK} font={F.hanken} weight={650} p={p} />
      </div>
      {end ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, opacity: cta }}>
          <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: portrait ? 48 : 42, color: brand.accent, borderBottom: `1.5px solid ${brand.accent}`, paddingBottom: 4 }}>{brand.cta} →</div>
          <div style={caps(portrait ? 22 : 18)}>{cleanUrl(brand.url)}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------- furniture */

const Overlay: React.FC = () => {
  const f = useCurrentFrame();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { spec } = useTpl();
  const m = landscape ? 46 : 36;
  // page number: the scene whose start the playhead has passed
  const page = sceneStarts(spec).filter((t) => f >= t + 6).length || 1;
  const o = tween(f, [0, 20], [0, 1]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: m, top: m, right: m, bottom: m, border: `1px solid ${RULE}`, opacity: o }} />
      <div style={{ position: "absolute", left: m + 24, top: m + 18, ...caps(portrait ? 17 : 14), opacity: o }}>{brand.name} — Launch Edition</div>
      <div style={{ position: "absolute", right: m + 24, top: m + 18, ...caps(portrait ? 17 : 14), opacity: o }}>Vol. 01</div>
      <div style={{ position: "absolute", right: m + 24, bottom: m + 16, fontFamily: F.serif, fontStyle: "italic", fontSize: portrait ? 26 : 22, color: SOFT, opacity: o }}>
        {page} / {spec.scenes.length}
      </div>
      <Grain opacity={0.08} blend="multiply" />
    </AbsoluteFill>
  );
};

export const editorial: TemplateDef = {
  id: "editorial",
  fonts: { display: F.serif, text: F.hanken },
  palette: (b) => {
    const accent = tune(b.accent, 0.62, 0.42);
    return brandWith(b, { paper: PAPER, ink: INK, accent, onAccent: onColor(accent) });
  },
  productField: (b) => fieldFor(PAPER, INK, b.accent),
  Hook,
  Title,
  Stats,
  End: (p) => <LogoMoment {...p} end />,
  Wordmark: (p) => <LogoMoment {...p} />,
  Split,
  Product,
  Overlay,
  transitions: { push: "page", wipe: "page", zoom: "rise", fade: "dip" },
  transitionColors: () => [PAPER, PAPER],
};
