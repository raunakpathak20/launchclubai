/**
 * Carousels for LinkedIn (PDF) and Instagram (PNG): one slide per frame, 1080x1350 or 1080x1080.
 * Same brand, typeface and product shots as the films, laid out for a phone held at arm's length:
 * headlines 76 px and up, body at least half of that, one idea per slide, generous margins,
 * a header (logo, counter) and a footer (URL, progress) that stay put while the content changes.
 */
import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, useCurrentFrame } from "remotion";
import "../fonts";
import { asset } from "../asset";
import { brandStack, useBrandFonts } from "../brandfonts";
import { Camera, presetKeys, tourKeys } from "../core/Camera";
import { Mark } from "../core/Mark";
import { customShot } from "../shots";
import { FONT_FAMILY, ThemeContext, FieldContext, alpha, luminance } from "../theme";
import { SHOTS } from "../ui";
import type { Shot } from "../ui/shot";
import type { Footage, UiVariant } from "../types";
import { CAROUSEL_SIZES, SLIDE_STRIDE, type CarouselSpec, type Slide } from "./spec";

const M = 84; // outer margin
const FOOT = 156; // footer band: visuals stop above it
const INTER_DISPLAY = "'Inter Display', 'Inter Variable', system-ui, sans-serif";

type Look = { bg: string; fg: string; muted: string; faint: string; accent: string; card: string; line: string; dark: boolean; onAccent: string };

const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

const lookFor = (spec: CarouselSpec, slide: Slide): Look => {
  const b = spec.brand;
  const accentBg = spec.style === "bold" && (slide.type === "cover" || slide.type === "cta");
  if (accentBg) return { bg: b.accent, fg: b.onAccent, muted: alpha(b.onAccent, 0.72), faint: alpha(b.onAccent, 0.16), accent: b.onAccent, card: alpha(b.onAccent, 0.1), line: alpha(b.onAccent, 0.22), dark: luminance(b.accent) < 0.5, onAccent: b.accent };
  if (spec.style === "dark") {
    const bg = luminance(b.paper) < 0.3 ? b.paper : "#0B0B0E";
    return { bg, fg: "#F4F4F6", muted: "rgba(244,244,246,0.64)", faint: "rgba(244,244,246,0.1)", accent: luminance(b.accent) < 0.18 ? mix(b.accent, "#FFFFFF", 0.4) : b.accent, card: "rgba(255,255,255,0.05)", line: "rgba(255,255,255,0.12)", dark: true, onAccent: b.onAccent };
  }
  const bg = luminance(b.paper) > 0.6 ? b.paper : "#FFFFFF";
  const fg = luminance(b.ink) < 0.4 ? b.ink : "#0B0B0C";
  return { bg, fg, muted: alpha(fg, 0.62), faint: alpha(fg, 0.07), accent: b.accent, card: mix(bg, fg, 0.035), line: alpha(fg, 0.1), dark: false, onAccent: b.onAccent };
};

/* ------------------------------------------------------------------ text */

/** Largest size (step 2 px) at which the text fits the box, assuming ~0.52 em per character for a bold sans. */
const fit = (text: string, w: number, h: number, max: number, min: number, em = 0.52, lh = 1.04) => {
  for (let s = max; s > min; s -= 2) {
    const lines = text.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil((l.length * em * s) / w)), 0);
    if (lines * s * lh <= h) return s;
  }
  return min;
};

/** Height a block of text takes at this size (same rough metrics as fit). */
const textH = (text: string | undefined, w: number, size: number, em: number, lh: number) =>
  text ? text.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil((l.length * em * size) / w)), 0) * size * lh : 0;

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%$₹]/gu, "");
const Headline: React.FC<{ text: string; highlight?: string; size: number; look: Look; font: string; align?: "left" | "center"; weight?: number }> = ({ text, highlight, size, look, font, align = "left", weight = 680 }) => {
  const hl = new Set((highlight ?? "").split(/\s+/).map(norm).filter(Boolean));
  return (
    <div style={{ fontFamily: font, fontSize: size, fontWeight: weight, lineHeight: 1.04, letterSpacing: "-0.035em", color: look.fg, textAlign: align, textWrap: "balance" } as React.CSSProperties}>
      {text.split("\n").map((line, i) => (
        <div key={i}>
          {line.split(/(\s+)/).map((w, j) => (hl.has(norm(w)) ? <span key={j} style={{ color: look.accent }}>{w}</span> : <React.Fragment key={j}>{w}</React.Fragment>))}
        </div>
      ))}
    </div>
  );
};

const Kicker: React.FC<{ text: string; look: Look; font: string; pill?: boolean }> = ({ text, look, font, pill }) =>
  pill ? (
    <div style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 12, padding: "12px 22px", borderRadius: 999, background: look.faint, color: look.fg, fontFamily: font, fontWeight: 600, fontSize: 26, letterSpacing: "0.01em" }}>
      <span style={{ width: 10, height: 10, borderRadius: 10, background: look.accent }} />
      {text}
    </div>
  ) : (
    <div style={{ fontFamily: font, fontWeight: 650, fontSize: 25, letterSpacing: "0.14em", textTransform: "uppercase", color: look.accent }}>{text}</div>
  );

const Body: React.FC<{ text: string; look: Look; font: string; size?: number; max?: number }> = ({ text, look, font, size = 36, max }) => (
  <div style={{ fontFamily: font, fontSize: size, lineHeight: 1.38, color: look.muted, maxWidth: max, letterSpacing: "-0.005em", textWrap: "pretty" } as React.CSSProperties}>{text}</div>
);

/* --------------------------------------------------------------- visuals */

/** A product shot frozen on one frame: the whole window, or a close-up on one of its focus points. */
const ShotStill: React.FC<{ slide: Slide; w: number; h: number; bleed?: boolean }> = ({ slide, w, h, bleed }) => {
  const shot: (Shot & { frames?: number }) | undefined = customShot(slide.shot) ?? SHOTS[slide.shot as UiVariant];
  if (!shot) return null;
  const D = shot.frames ?? 150;
  const pts = [...shot.focus(D)].sort((a, b) => a.at - b.at);
  const k = Math.max(0, Math.min(pts.length - 1, slide.focus ?? pts.length - 1));
  const detail = slide.view === "detail" && !!shot.frame && pts.length > 0;
  // default frame: a close-up holds just before the shot moves on to its next point; the window, on the payoff (last frame)
  const at = Math.max(0, Math.min(D - 1, slide.frame ?? (detail && pts[k + 1] ? pts[k + 1].at - 1 : D - 1)));
  const S = shot.Component;
  let keys;
  if (detail) keys = tourKeys(D, [{ ...pts[k], at: 0, zoom: 1.9 }], shot.stage, shot.frame!, w, h, { contain: true }).slice(-1);
  else if (shot.frame && bleed) {
    // fill the box's width with the window and pin its top-left corner: the rest runs off the slide
    const fr = shot.frame, st = shot.stage;
    const fit = Math.min(w / st.w, h / st.h);
    const sc = Math.max(w / fr.w, h / fr.h);
    keys = [{ at: 0, zoom: sc / fit, x: (w / 2 + fr.x * sc) / (st.w * sc), y: (h / 2 + fr.y * sc) / (st.h * sc) }];
  } else if (shot.frame) keys = tourKeys(D, [], shot.stage, shot.frame, w, h, { still: true, contain: true }).slice(0, 1);
  else keys = presetKeys("static", D, [], 1).slice(0, 1);
  return (
    <Freeze frame={at}>
      <Camera keys={keys} stageW={shot.stage.w} stageH={shot.stage.h} w={w} h={h} blur={0}>
        <S D={D} />
      </Camera>
    </Freeze>
  );
};

/** A captured page, cropped to one region (or its top), in a browser frame. */
const PageStill: React.FC<{ fx: Footage; region?: string; w: number; h: number; look: Look }> = ({ fx, region, w, h, look }) => {
  const cap = fx.desktop;
  if (!cap) return null;
  const r = cap.regions.find((x) => x.id === region);
  const pad = 36;
  const box = r ? { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), w: Math.min(cap.width, r.w + pad * 2), h: r.h + pad * 2 } : { x: 0, y: 0, w: cap.width, h: Math.min(cap.height, cap.width * (h / w)) };
  const k = Math.min(w / box.w, h / box.h);
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: look.dark ? "#111" : "#fff" }}>
      <Img src={asset(cap.src)} style={{ position: "absolute", width: cap.width * k, left: (w - box.w * k) / 2 - box.x * k, top: (h - box.h * k) / 2 - box.y * k }} />
    </div>
  );
};

const Visual: React.FC<{ slide: Slide; spec: CarouselSpec; w: number; h: number; look: Look; bleed?: boolean }> = ({ slide, spec, w, h, look, bleed }) => {
  const fx = slide.asset ? spec.footage?.find((x) => x.id === slide.asset) : undefined;
  if (slide.shot) return <ShotStill slide={slide} w={w} h={h} bleed={bleed} />;
  if (fx?.kind === "page" || (fx?.kind === "image" && fx.desktop)) return <PageStill fx={fx} region={slide.region} w={w} h={h} look={look} />;
  if (fx?.video)
    return (
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        <OffthreadVideo src={asset(fx.video.src)} startFrom={Math.round((slide.frame ?? 60))} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    );
  if (slide.image) return <Img src={asset(slide.image)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
  return null;
};
const hasVisual = (s: Slide) => !!(s.shot || s.asset || s.image);

/** The product, bleeding off the bottom (and right) edge: the window feels larger than the slide. */
const Bleed: React.FC<{ slide: Slide; spec: CarouselSpec; top: number; look: Look; W: number; H: number; tilt?: boolean }> = ({ slide, spec, top, look, W, H, tilt }) => {
  const shot = slide.shot ? customShot(slide.shot) : undefined;
  const phone = !!shot && shot.stage.w < 1600 && shot.stage.h >= shot.stage.w;
  const detail = slide.view === "detail";
  const bottom = H - FOOT - (tilt ? 30 : 0);
  const h = Math.max(240, bottom - top);
  // phone: centred, its own frame; detail: inside the margins; window: runs off the right edge
  const w = phone ? Math.min(W - 2 * M, h * 0.5) : detail ? W - 2 * M : W - M + 60;
  const left = phone ? (W - w) / 2 : M;
  return (
    <div style={{ position: "absolute", left, top, width: w, height: h, borderRadius: phone ? 0 : 24, overflow: "hidden", background: look.dark ? "#141417" : "#FFFFFF", boxShadow: phone ? "none" : `0 50px 100px -40px ${alpha("#000000", look.dark ? 0.75 : 0.32)}, 0 0 0 ${look.dark ? 1 : 1.5}px ${look.dark ? look.line : alpha(look.fg, 0.12)}`, transform: tilt ? "rotate(-2deg)" : undefined, transformOrigin: "0% 0%" }}>
      <Visual slide={slide} spec={spec} w={w} h={h} look={look} bleed={!phone && !detail} />
    </div>
  );
};

/* ---------------------------------------------------------------- chrome */

const Chrome: React.FC<{ spec: CarouselSpec; i: number; look: Look; font: string; W: number; H: number }> = ({ spec, i, look, font, W, H }) => {
  const n = spec.slides.length;
  const b = spec.brand;
  const url = b.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <>
      <div style={{ position: "absolute", left: M, right: M, top: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Mark size={46} color={look.accent === look.fg ? look.fg : b.accent} />
          <span style={{ fontFamily: font, fontWeight: 650, fontSize: 30, letterSpacing: "-0.02em", color: look.fg }}>{b.name}</span>
        </div>
        <span style={{ fontFamily: font, fontWeight: 550, fontSize: 24, color: look.muted, fontVariantNumeric: "tabular-nums", letterSpacing: "0.04em" }}>
          {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </span>
      </div>
      <div style={{ position: "absolute", left: M, right: M, bottom: 56, display: "flex", alignItems: "center", gap: 28 }}>
        <span style={{ fontFamily: font, fontWeight: 550, fontSize: 24, color: look.muted }}>{url}</span>
        <div style={{ flex: 1, height: 4, borderRadius: 4, background: look.faint, overflow: "hidden" }}>
          <div style={{ width: `${((i + 1) / n) * 100}%`, height: "100%", background: look.accent, borderRadius: 4 }} />
        </div>
        {i < n - 1 ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10, fontFamily: font, fontWeight: 650, fontSize: 24, color: look.fg }}>
            {i === 0 ? "Swipe" : ""}
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={look.fg} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        ) : null}
      </div>
    </>
  );
};

/** One continuous line across the whole set: each slide shows its own stretch of it. */
const Rail: React.FC<{ i: number; n: number; look: Look; W: number; H: number }> = ({ i, n, look, W, H }) => {
  const total = W * n;
  const pts: string[] = [];
  for (let x = 0; x <= total; x += 24) {
    const y = H * 0.8 + Math.sin(x / 520) * H * 0.07 + Math.sin(x / 190) * 14;
    pts.push(`${x.toFixed(0)},${y.toFixed(1)}`);
  }
  return (
    <svg width={W} height={H} viewBox={`${i * W} 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      <polyline points={pts.join(" ")} fill="none" stroke={look.accent} strokeOpacity={look.dark ? 0.32 : 0.2} strokeWidth={3} />
    </svg>
  );
};

/** Soft light in the brand colour, placed differently on every slide. */
const Glow: React.FC<{ i: number; look: Look; W: number; H: number }> = ({ i, look, W, H }) => (
  <AbsoluteFill style={{ background: `radial-gradient(${W * 0.9}px ${H * 0.55}px at ${i % 2 ? 88 : 12}% ${i % 3 === 0 ? 92 : 8}%, ${alpha(look.accent, look.dark ? 0.26 : 0.11)}, transparent 70%)` }} />
);

/* ---------------------------------------------------------------- slides */

type P = { slide: Slide; spec: CarouselSpec; i: number; look: Look; D: string; T: string; W: number; H: number };
const CONTENT_TOP = 170;

const Cover: React.FC<P> = ({ slide, spec, look, D, T, W, H }) => {
  const vis = hasVisual(slide);
  const room = vis ? H * (H > 1200 ? 0.4 : 0.44) : H - CONTENT_TOP - FOOT - 80;
  const size = fit(slide.headline, W - 2 * M, room - (slide.kicker ? 90 : 0), vis ? 120 : 150, 72);
  const bodySize = H > 1200 ? 36 : 32;
  const top = CONTENT_TOP + (vis ? 20 : 0);
  const textBottom = top + (slide.kicker ? 54 + 32 : 0) + textH(slide.headline, W - 2 * M, size, 0.52, 1.04) + (slide.body ? 32 + textH(slide.body, W - 2 * M - 60, bodySize, 0.5, 1.38) : 0);
  return (
    <>
      <div style={{ position: "absolute", left: M, right: M, top, bottom: vis ? undefined : FOOT, display: "flex", flexDirection: "column", justifyContent: vis ? "flex-start" : "center", gap: 32 }}>
        {slide.kicker ? <Kicker text={slide.kicker} look={look} font={T} pill /> : null}
        <Headline text={slide.headline} highlight={slide.highlight} size={size} look={look} font={D} weight={720} />
        {slide.body ? <Body text={slide.body} look={look} font={T} size={bodySize} max={W - 2 * M - 60} /> : null}
      </div>
      {vis ? <Bleed slide={slide} spec={spec} top={Math.max(H * 0.5, Math.min(H * 0.62, textBottom + 80))} look={look} W={W} H={H} tilt /> : null}
    </>
  );
};

const Statement: React.FC<P> = ({ slide, look, D, T, W, H }) => {
  const size = fit(slide.headline, W - 2 * M, H * 0.5, 112, 64);
  return (
    <div style={{ position: "absolute", left: M, right: M, top: CONTENT_TOP, bottom: FOOT, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
      {slide.kicker ? <Kicker text={slide.kicker} look={look} font={T} /> : null}
      <Headline text={slide.headline} highlight={slide.highlight} size={size} look={look} font={D} />
      {slide.body ? <Body text={slide.body} look={look} font={T} size={38} /> : null}
    </div>
  );
};

const Feature: React.FC<P> = ({ slide, spec, i, look, D, T, W, H }) => {
  const vis = hasVisual(slide);
  const size = fit(slide.headline, W - 2 * M, H > 1200 ? 250 : 190, 88, 58);
  const bodySize = H > 1200 ? 33 : 30;
  const n = spec.slides.slice(0, i + 1).filter((s) => s.type === "feature").length;
  const kicker = `${String(n).padStart(2, "0")}${slide.kicker ? ` — ${slide.kicker}` : ""}`;
  const top = CONTENT_TOP + 10;
  const textBottom = top + 30 + 24 + textH(slide.headline, W - 2 * M, size, 0.52, 1.04) + (slide.body ? 24 + textH(slide.body, W - 2 * M - 40, bodySize, 0.5, 1.38) : 0);
  return (
    <>
      <div style={{ position: "absolute", left: M, right: M, top, bottom: vis ? undefined : FOOT, display: "flex", flexDirection: "column", justifyContent: vis ? "flex-start" : "center", gap: 24 }}>
        <Kicker text={kicker} look={look} font={T} />
        <Headline text={slide.headline} highlight={slide.highlight} size={size} look={look} font={D} />
        {slide.body ? <Body text={slide.body} look={look} font={T} size={bodySize} max={W - 2 * M - 40} /> : null}
      </div>
      {vis ? <Bleed slide={slide} spec={spec} top={Math.max(H * 0.36, Math.min(H * 0.56, textBottom + 64))} look={look} W={W} H={H} /> : null}
    </>
  );
};

const Steps: React.FC<P> = ({ slide, look, D, T, W, H }) => {
  const items = (slide.items ?? []).slice(0, 4);
  return (
    <div style={{ position: "absolute", left: M, right: M, top: CONTENT_TOP, bottom: FOOT, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34 }}>
      {slide.kicker ? <Kicker text={slide.kicker} look={look} font={T} /> : null}
      <Headline text={slide.headline} highlight={slide.highlight} size={fit(slide.headline, W - 2 * M, 200, 84, 56)} look={look} font={D} />
      <div style={{ display: "flex", flexDirection: "column", gap: 0, marginTop: 14 }}>
        {items.map((it, j) => (
          <div key={j} style={{ display: "flex", gap: 34, padding: `${H > 1200 && items.length <= 3 ? 40 : 28}px 0`, borderTop: `2px solid ${look.line}` }}>
            <div style={{ fontFamily: D, fontWeight: 750, fontSize: 60, lineHeight: 1, color: look.accent, width: 86, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>{String(j + 1).padStart(2, "0")}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
              <div style={{ fontFamily: D, fontWeight: 650, fontSize: 44, letterSpacing: "-0.02em", color: look.fg, lineHeight: 1.12 }}>{it.title}</div>
              {it.body ? <div style={{ fontFamily: T, fontSize: 31, lineHeight: 1.36, color: look.muted }}>{it.body}</div> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Stat: React.FC<P> = ({ slide, look, D, T, W, H }) => {
  const it = slide.items?.[0];
  const value = it?.value ?? slide.headline;
  const vs = fit(value, W - 2 * M, 340, 300, 120, 0.56, 1);
  return (
    <div style={{ position: "absolute", left: M, right: M, top: CONTENT_TOP, bottom: FOOT, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
      {slide.kicker ? <Kicker text={slide.kicker} look={look} font={T} /> : null}
      <div style={{ fontFamily: D, fontWeight: 760, fontSize: vs, lineHeight: 0.95, letterSpacing: "-0.055em", color: look.accent, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <div style={{ fontFamily: D, fontWeight: 650, fontSize: fit(it?.title ?? "", W - 2 * M, 160, 64, 44), letterSpacing: "-0.025em", lineHeight: 1.1, color: look.fg }}>{it?.title ?? (it ? "" : "")}</div>
      {slide.body || it?.body ? <Body text={(slide.body ?? it?.body)!} look={look} font={T} size={32} /> : null}
      {H > 1200 && slide.items && slide.items.length > 1 ? (
        <div style={{ display: "flex", gap: 40, marginTop: 40, paddingTop: 34, borderTop: `2px solid ${look.line}` }}>
          {slide.items.slice(1, 3).map((x, j) => (
            <div key={j} style={{ flex: 1 }}>
              <div style={{ fontFamily: D, fontWeight: 720, fontSize: 72, letterSpacing: "-0.045em", color: look.fg }}>{x.value}</div>
              <div style={{ fontFamily: T, fontSize: 28, color: look.muted, marginTop: 6 }}>{x.title}</div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};

const Icon: React.FC<{ ok: boolean; color: string }> = ({ ok, color }) => (
  <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 4 }}>
    {ok ? <path d="M5 12.5l4.2 4.2L19 7" /> : <path d="M6 6l12 12M18 6L6 18" />}
  </svg>
);

const Compare: React.FC<P> = ({ slide, spec, look, D, T, W, H }) => {
  const col = (title: string, rows: string[], ok: boolean) => (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 22, padding: 36, borderRadius: 28, background: ok ? alpha(look.accent, look.dark ? 0.16 : 0.08) : look.card, border: `2px solid ${ok ? alpha(look.accent, 0.4) : look.line}` }}>
      <div style={{ fontFamily: T, fontWeight: 700, fontSize: 24, letterSpacing: "0.14em", textTransform: "uppercase", color: ok ? look.accent : look.muted }}>{title}</div>
      {rows.slice(0, 5).map((r, j) => (
        <div key={j} style={{ display: "flex", gap: 14, fontFamily: T, fontSize: 31, lineHeight: 1.3, color: ok ? look.fg : look.muted, textDecoration: ok ? "none" : "none" }}>
          <Icon ok={ok} color={ok ? look.accent : alpha(look.fg, 0.4)} />
          <span>{r}</span>
        </div>
      ))}
    </div>
  );
  return (
    <div style={{ position: "absolute", left: M, right: M, top: CONTENT_TOP, bottom: FOOT, display: "flex", flexDirection: "column", justifyContent: "center", gap: H > 1200 ? 40 : 28 }}>
      {slide.kicker ? <Kicker text={slide.kicker} look={look} font={T} /> : null}
      <Headline text={slide.headline} highlight={slide.highlight} size={fit(slide.headline, W - 2 * M, H > 1200 ? 200 : 150, 80, 52)} look={look} font={D} />
      <div style={{ display: "flex", flexDirection: H > 1200 ? "column" : "row", gap: 22 }}>
        {col("Before", slide.before ?? [], false)}
        {col(`With ${spec.brand.name}`, slide.after ?? [], true)}
      </div>
    </div>
  );
};

const List: React.FC<P> = ({ slide, look, D, T, W }) => (
  <div style={{ position: "absolute", left: M, right: M, top: CONTENT_TOP, bottom: FOOT, display: "flex", flexDirection: "column", justifyContent: "center", gap: 40 }}>
    {slide.kicker ? <Kicker text={slide.kicker} look={look} font={T} /> : null}
    <Headline text={slide.headline} highlight={slide.highlight} size={fit(slide.headline, W - 2 * M, 220, 84, 56)} look={look} font={D} />
    <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
      {(slide.items ?? []).slice(0, 6).map((it, j) => (
        <div key={j} style={{ display: "flex", gap: 22, alignItems: "flex-start" }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: alpha(look.accent, look.dark ? 0.2 : 0.12), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Icon ok color={look.accent} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontFamily: D, fontWeight: 640, fontSize: 40, letterSpacing: "-0.02em", color: look.fg, lineHeight: 1.18 }}>{it.title}</div>
            {it.body ? <div style={{ fontFamily: T, fontSize: 29, lineHeight: 1.36, color: look.muted }}>{it.body}</div> : null}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const Quote: React.FC<P> = ({ slide, look, D, T, W, H }) => (
  <div style={{ position: "absolute", left: M, right: M, top: CONTENT_TOP, bottom: FOOT, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34 }}>
    <div style={{ fontFamily: D, fontWeight: 800, fontSize: 200, lineHeight: 0.6, color: look.accent, height: 90 }}>“</div>
    <Headline text={slide.headline} highlight={slide.highlight} size={fit(slide.headline, W - 2 * M, H * 0.45, 76, 46, 0.5, 1.2)} look={look} font={D} weight={560} />
    {slide.author ? <div style={{ fontFamily: T, fontWeight: 600, fontSize: 30, color: look.muted }}>— {slide.author}</div> : null}
  </div>
);

const Cta: React.FC<P> = ({ slide, spec, look, D, T, W, H }) => {
  const b = spec.brand;
  const size = fit(slide.headline, W - 2 * M, H * 0.32, 116, 64);
  const url = b.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <div style={{ position: "absolute", left: M, right: M, top: CONTENT_TOP, bottom: FOOT, display: "flex", flexDirection: "column", justifyContent: "center", gap: 44 }}>
      <Mark size={120} color={look.accent === look.fg ? look.fg : b.accent} />
      <Headline text={slide.headline} highlight={slide.highlight} size={size} look={look} font={D} weight={720} />
      {slide.body ? <Body text={slide.body} look={look} font={T} size={36} /> : null}
      <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ padding: "24px 40px", borderRadius: Math.min(999, 18), background: look.accent, color: look.onAccent === look.accent ? look.bg : look.accent === look.fg ? look.bg : b.onAccent, fontFamily: T, fontWeight: 700, fontSize: 34, letterSpacing: "-0.01em" }}>{b.cta}</div>
        {url ? <div style={{ fontFamily: T, fontWeight: 600, fontSize: 34, color: look.fg }}>{url}</div> : null}
      </div>
    </div>
  );
};

const SLIDES: Record<Slide["type"], React.FC<P>> = { cover: Cover, statement: Statement, feature: Feature, steps: Steps, stat: Stat, compare: Compare, list: List, quote: Quote, cta: Cta };

/* ------------------------------------------------------------------ root */

export const Carousel: React.FC<CarouselSpec> = (spec) => {
  useBrandFonts(spec.brand);
  const i = Math.min(spec.slides.length - 1, Math.floor(useCurrentFrame() / SLIDE_STRIDE));
  const slide = spec.slides[i];
  const { width: W, height: H } = CAROUSEL_SIZES[spec.size];
  const look = lookFor(spec, slide);
  const T = spec.brand.fontText ? brandStack(spec.brand.fontText) : FONT_FAMILY[spec.brand.font] ?? FONT_FAMILY.Inter;
  const D = spec.brand.typeface !== "template" && spec.brand.fontDisplay ? brandStack(spec.brand.fontDisplay) : INTER_DISPLAY;
  const Comp = SLIDES[slide.type] ?? Statement;
  const field = { bg: look.bg, fg: look.fg, muted: look.muted, rule: look.line, accent: look.accent, dark: look.dark };
  return (
    <ThemeContext.Provider value={{ brand: spec.brand, font: T }}>
      <FieldContext.Provider value={field}>
        <AbsoluteFill style={{ background: look.bg, fontFamily: T, overflow: "hidden" }}>
          <Glow i={i} look={look} W={W} H={H} />
          {spec.rail ? <Rail i={i} n={spec.slides.length} look={look} W={W} H={H} /> : null}
          <Comp slide={slide} spec={spec} i={i} look={look} D={D} T={T} W={W} H={H} />
          <Chrome spec={spec} i={i} look={look} font={T} W={W} H={H} />
        </AbsoluteFill>
      </FieldContext.Provider>
    </ThemeContext.Provider>
  );
};
