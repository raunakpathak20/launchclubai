/**
 * POP — the consumer-app launch. Cream paper, three loud colours from the brand's hue, thick ink
 * outlines and hard offset shadows (neo-brutalist), stickers that slap on with a bounce.
 * Opener: colour tiles spring in one per word, the words land in them, then the tiles snap together
 * into one lockup and a sticker slaps on.
 * Type: Bricolage Grotesque at its boldest. Edit: circle reveals and colour bars.
 */
import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CountUp } from "../core/kit";
import { EASE, tween, useLayout } from "../motion";
import { useTheme } from "../theme";
import type { Brand, Scene } from "../types";
import { F, Logo, ShotBox, Words, brandWith, cleanUrl, fieldFor, fitSize, fromHsl, hueOf, onColor, useTpl } from "./kit";
import type { TemplateDef } from "./types";

const CREAM = "#FFF6E9";
const INK = "#111111";

/** Three colours from the brand hue: the accent, a complement and a sunny third. */
export const trio = (accent: string) => {
  const h = hueOf(accent);
  const sunny = h > 25 && h < 85 ? h + 200 : 46;
  return [fromHsl(h, 0.9, 0.62), fromHsl(h + 150, 0.75, 0.62), fromHsl(sunny, 0.95, 0.6)];
};

const box = (bg: string, r = 28, sh = 10): React.CSSProperties => ({ background: bg, border: `4px solid ${INK}`, borderRadius: r, boxShadow: `${sh}px ${sh}px 0 ${INK}` });

const useSpring = (start: number, damping = 11, mass = 0.7) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - start, fps, config: { damping, mass, stiffness: 180 } });
};

/** A sticker that slaps on: overshoot scale + rotation settle. */
const Sticker: React.FC<{ text: string; start: number; bg: string; rot?: number; size?: number; style?: React.CSSProperties }> = ({ text, start, bg, rot = -8, size = 30, style }) => {
  const s = useSpring(start, 9, 0.6);
  return (
    <div style={{ position: "absolute", ...style, transform: `rotate(${rot + (1 - s) * 30}deg) scale(${s})`, ...box(bg, 999, 6), padding: `${size * 0.4}px ${size * 0.8}px`, fontFamily: F.brico, fontWeight: 800, fontSize: size, color: onColor(bg), whiteSpace: "nowrap", letterSpacing: "-0.02em" }}>
      {text}
    </div>
  );
};

const Head: React.FC<{ text: string; highlight?: string; size: number; start?: number; align?: "left" | "center" }> = ({ text, highlight, size, start = 0, align = "center" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { brand } = useTheme();
  const [, , c3] = trio(brand.accent);
  return (
    <Words
      text={text}
      highlight={highlight}
      align={align}
      gap="0.2em"
      style={{ fontFamily: F.brico, fontWeight: 800, fontSize: size, lineHeight: 1.0, letterSpacing: "-0.045em", color: INK }}
      render={(w) => {
        const s = spring({ frame: f - start - w.i * 2.5, fps, config: { damping: 10, mass: 0.6, stiffness: 200 } });
        return (
          <span style={{ display: "inline-block", transform: `translateY(${(1 - s) * 0.6}em) rotate(${(1 - s) * (w.i % 2 ? 8 : -8)}deg)`, opacity: Math.min(1, s * 2), position: "relative", padding: w.hl ? "0 0.12em" : undefined }}>
            {w.hl ? <span style={{ position: "absolute", inset: "0.12em -0.02em 0.02em", background: c3, borderRadius: "0.16em", zIndex: -1, transform: `rotate(-1.5deg) scaleX(${tween(f, [start + 10, start + 20], [0, 1], EASE.expoOut)})`, transformOrigin: "0 50%" }} /> : null}
            {w.w}
          </span>
        );
      }}
    />
  );
};

/* ------------------------------------------------------------- opener */

const Hook: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const cols = trio(brand.accent);
  const all = scene.headline.replace(/\n/g, " ").split(" ").filter(Boolean);
  // up to four tiles: group words evenly
  const n = Math.min(4, all.length);
  const per = Math.ceil(all.length / n);
  const groups = Array.from({ length: n }, (_, i) => all.slice(i * per, (i + 1) * per).join(" ")).filter(Boolean);
  const merge = 8 + groups.length * 8 + 14; // tiles collapse into the lockup
  const m = tween(f, [merge, merge + 14], [0, 1], EASE.quintInOut);
  const tilesGone = f > merge + 14;
  const tileW = landscape ? W * 0.21 : W * 0.4;
  const tileH = landscape ? H * 0.46 : H * 0.2;
  const positions = groups.map((_, i) =>
    landscape ? { x: W / 2 + (i - (groups.length - 1) / 2) * (tileW + 30), y: H / 2 } : { x: W / 2 + (i % 2 ? 1 : -1) * (tileW / 2 + 16) * (groups.length > 1 ? 1 : 0), y: H / 2 + (Math.floor(i / 2) - (Math.ceil(groups.length / 2) - 1) / 2) * (tileH + 30) },
  );
  const size = fitSize(scene.headline, W * (landscape ? 0.78 : 0.86), 0.55, landscape ? 170 : portrait ? 130 : 120);
  return (
    <AbsoluteFill style={{ background: CREAM, overflow: "hidden" }}>
      {!tilesGone
        ? groups.map((g, i) => {
            const s = spring({ frame: f - 4 - i * 8, fps, config: { damping: 11, mass: 0.7, stiffness: 170 } });
            const pos = positions[i];
            const rot = [-6, 5, -3, 7][i];
            const fsz = Math.min(tileW / Math.max(3, g.length) / 0.5, tileH * 0.36, landscape ? 110 : 90);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: pos.x - tileW / 2 + (W / 2 - pos.x) * m,
                  top: pos.y - tileH / 2 + (H / 2 - pos.y) * m,
                  width: tileW,
                  height: tileH,
                  ...box(cols[i % 3], 36, 12),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: 20,
                  transform: `translateY(${(1 - s) * H * 0.7}px) rotate(${rot * (1 - m)}deg) scale(${1 - m * 0.6})`,
                  opacity: 1 - tween(f, [merge + 8, merge + 14], [0, 1]),
                  fontFamily: F.brico,
                  fontWeight: 800,
                  fontSize: fsz,
                  lineHeight: 0.98,
                  letterSpacing: "-0.04em",
                  color: onColor(cols[i % 3]),
                }}
              >
                {g}
              </div>
            );
          })
        : null}
      {f >= merge + 6 ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: `0 ${W * 0.08}px` }}>
          <Head text={scene.headline} highlight={scene.highlight} size={size} start={merge + 6} />
          <Sticker text={scene.kicker || `new · ${brand.name}`} start={merge + 20} bg={cols[1]} size={portrait ? 34 : 30} style={{ left: landscape ? W * 0.12 : W * 0.08, top: landscape ? H * 0.2 : H * 0.28 }} />
          <Sticker text="✦ just launched" start={merge + 28} bg={cols[0]} rot={7} size={portrait ? 30 : 26} style={{ right: landscape ? W * 0.12 : W * 0.08, bottom: landscape ? H * 0.2 : H * 0.28 }} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- title */

const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { width: W } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { index } = useTpl();
  const cols = trio(brand.accent);
  const bg = [CREAM, cols[0], cols[1]][index % 3];
  const size = fitSize(scene.headline, W * (landscape ? 0.78 : 0.86), 0.55, landscape ? 160 : portrait ? 124 : 112);
  return (
    <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center", padding: `0 ${W * 0.08}px` }}>
      <Head text={scene.headline} highlight={scene.highlight} size={size} />
      {scene.kicker ? <Sticker text={scene.kicker} start={12} bg={bg === CREAM ? cols[2] : CREAM} size={portrait ? 32 : 28} style={{ left: W * 0.1, top: landscape ? "18%" : "24%" }} /> : null}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ product */

const Product: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const { index } = useTpl();
  const cols = trio(brand.accent);
  const bg = cols[index % 3];
  const s = useSpring(0, 13, 0.8);
  const k = landscape ? 0.8 : 0.84;
  const w = W * k, h = H * k * (landscape ? 1 : 0.9);
  const rot = (index % 2 ? 1.6 : -1.6) * s;
  const cap = scene.headline.replace(/\n/g, " ");
  return (
    <AbsoluteFill style={{ background: bg }}>
      {/* checker pattern */}
      <AbsoluteFill style={{ opacity: 0.12, backgroundImage: `radial-gradient(${INK} 2.5px, transparent 3px)`, backgroundSize: "44px 44px" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: landscape ? 30 : 80 }}>
        <div style={{ width: w, height: h, ...box(CREAM, 34, 16), overflow: "hidden", position: "relative", transform: `translateY(${(1 - s) * H * 0.6}px) rotate(${rot}deg)` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
        </div>
      </AbsoluteFill>
      {cap ? <Sticker text={cap} start={14} bg={CREAM} rot={index % 2 ? 3 : -3} size={portrait ? 36 : 32} style={{ left: landscape ? W * 0.06 : W * 0.06, bottom: landscape ? H * 0.05 : H * 0.08 }} /> : null}
      {scene.kicker ? <Sticker text={scene.kicker} start={22} bg={cols[(index + 2) % 3]} rot={8} size={portrait ? 28 : 24} style={{ right: W * 0.06, top: landscape ? H * 0.06 : H * 0.07 }} /> : null}
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- split */

const Split: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const { landscape } = useLayout();
  const { brand } = useTheme();
  const cols = trio(brand.accent);
  const b = landscape ? { x: W * 0.46, y: H * 0.13, w: W * 0.47, h: H * 0.74 } : { x: W * 0.07, y: H * 0.46, w: W * 0.86, h: H * 0.42 };
  const s = useSpring(4, 12, 0.8);
  return (
    <AbsoluteFill style={{ background: CREAM }}>
      <div style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, ...box(cols[0], 30, 14), overflow: "hidden", transform: `translateX(${(1 - s) * W * 0.5}px) rotate(${1.5 * s}deg)` }}>
        <ShotBox scene={scene} w={b.w - 8} h={b.h - 8} />
      </div>
      <div style={{ position: "absolute", left: W * 0.07, top: landscape ? 0 : H * 0.08, bottom: landscape ? 0 : undefined, width: landscape ? W * 0.34 : W * 0.86, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22, alignItems: "flex-start" }}>
        <Head text={scene.headline} highlight={scene.highlight} size={landscape ? 92 : 84} align="left" />
        {(scene.items ?? []).slice(0, 3).map((it, i) => {
          const q = spring({ frame: f - 16 - i * 5, fps: 30, config: { damping: 12, mass: 0.6 } });
          return (
            <div key={i} style={{ ...box(cols[(i + 1) % 3], 16, 5), padding: "10px 20px", fontFamily: F.brico, fontWeight: 700, fontSize: 28, color: onColor(cols[(i + 1) % 3]), transform: `scale(${q}) rotate(${(i % 2 ? 1.5 : -1.5) * q}deg)` }}>
              {it.title}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------- stats */

const Stats: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const { landscape } = useLayout();
  const { brand } = useTheme();
  const cols = trio(brand.accent);
  const items = (scene.items ?? []).slice(0, 3);
  const cw = landscape ? W * 0.26 : W * 0.8;
  const ch = landscape ? H * 0.42 : H * 0.2;
  return (
    <AbsoluteFill style={{ background: CREAM, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: landscape ? 60 : 40 }}>
      {scene.headline ? <Head text={scene.headline} highlight={scene.highlight} size={landscape ? 80 : 70} /> : null}
      <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", gap: landscape ? 40 : 28 }}>
        {items.map((it, i) => {
          const st = 8 + i * 7;
          const s = spring({ frame: f - st, fps, config: { damping: 10, mass: 0.7, stiffness: 170 } });
          const v = it.value ?? it.title;
          const num = Math.min(ch * 0.5, cw / Math.max(3, v.length) / 0.56);
          return (
            <div key={i} style={{ width: cw, height: ch, ...box(cols[i % 3], 32, 12), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, transform: `scale(${s}) rotate(${[-3, 2, -2][i] * s}deg)`, color: onColor(cols[i % 3]) }}>
              <div style={{ fontFamily: F.brico, fontWeight: 800, fontSize: num, lineHeight: 1, letterSpacing: "-0.05em" }}>{it.value ? <CountUp value={it.value} start={st} dur={34} /> : it.title}</div>
              <div style={{ fontFamily: F.brico, fontWeight: 600, fontSize: 28 }}>{it.value ? it.title : ""}</div>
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
  const { width: W, height: H } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const { brand } = useTheme();
  const cols = trio(brand.accent);
  const s = useSpring(2, 10, 0.7);
  const c = useSpring(22, 9, 0.6);
  const press = tween(f, [40, 43], [0, 1]) * (1 - tween(f, [47, 50], [0, 1]));
  const sub = end ? scene.headline : scene.headline || brand.tagline;
  return (
    <AbsoluteFill style={{ background: cols[0], alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40 }}>
      <AbsoluteFill style={{ opacity: 0.14, backgroundImage: `radial-gradient(${INK} 2.5px, transparent 3px)`, backgroundSize: "44px 44px" }} />
      <div style={{ ...box(CREAM, 40, 12), padding: "30px 50px", transform: `scale(${s}) rotate(${-2 * s}deg)` }}>
        <Logo size={landscape ? 110 : 96} color={INK} font={F.brico} weight={800} p={Math.min(1, s)} />
      </div>
      {sub ? <Head text={sub} highlight={scene.highlight} size={landscape ? 70 : portrait ? 64 : 58} start={10} /> : null}
      {end ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div style={{ ...box(cols[2], 999, 10 - press * 8), padding: "22px 50px", fontFamily: F.brico, fontWeight: 800, fontSize: portrait ? 42 : 38, color: onColor(cols[2]), transform: `scale(${c}) translate(${press * 8}px, ${press * 8}px)` }}>{brand.cta} →</div>
          <div style={{ fontFamily: F.brico, fontWeight: 700, fontSize: 28, color: onColor(cols[0]), opacity: c }}>{cleanUrl(brand.url)}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const pop: TemplateDef = {
  id: "pop",
  fonts: { display: F.brico, text: F.brico },
  palette: (b: Brand) => {
    const [a] = trio(b.accent);
    return brandWith(b, { paper: CREAM, ink: INK, accent: a, onAccent: onColor(a) });
  },
  productField: (b) => fieldFor(CREAM, INK, b.accent),
  Hook,
  Title,
  Stats,
  End: (p) => <LogoMoment {...p} end />,
  Wordmark: (p) => <LogoMoment {...p} />,
  Split,
  Product,
  backdrop: (b, scene, i) => {
    const cols = trio(b.accent);
    if (scene.type === "title") return [CREAM, cols[0], cols[1]][i % 3];
    if (scene.type === "end" || scene.type === "wordmark") return cols[0];
    if (["hook", "split", "stats"].includes(scene.type)) return CREAM;
    return cols[i % 3];
  },
  transitions: { push: "circle", wipe: "blocks", zoom: "punch", fade: "circle" },
  transitionColors: (b) => {
    const [, c2, c3] = trio(b.accent);
    return [c2, c3];
  },
};
