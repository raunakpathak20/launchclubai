/**
 * Template transitions. Each template maps the four planned transition kinds (push, wipe, zoom, fade)
 * to its own moves, so timing stays the same while the edit feels completely different.
 */
import React from "react";
import { AbsoluteFill, random, useVideoConfig } from "remotion";
import { linearTiming, type TransitionPresentation, type TransitionPresentationComponentProps } from "@remotion/transitions";
import { EASE } from "../motion";
import { TRANSITION_FRAMES, type TransitionType } from "../types";

export type TStyle = "dip" | "slideBlur" | "whip" | "zoomThrough" | "flash" | "circle" | "beam" | "page" | "glitch" | "flare" | "blocks" | "punch" | "rise" | "glass" | "bloom" | "depth";
type P = { style: TStyle; color: string; color2: string };

const ramp = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

const Pres: React.FC<TransitionPresentationComponentProps<P>> = ({ children, presentationDirection, presentationProgress: p, passedProps }) => {
  const { width: W, height: H } = useVideoConfig();
  const inn = presentationDirection === "entering";
  const { style, color, color2 } = passedProps;
  switch (style) {
    case "dip": {
      // out → colour → in, the classic keynote breath (dips through the second colour: the backdrop)
      const o = inn ? ramp(p, 0.5, 1) : 1 - ramp(p, 0, 0.5);
      // Remotion can wrap a scene in its exit presentation (progress 0) for its whole life: stay transparent then
      return (
        <AbsoluteFill style={{ background: !inn && p === 0 ? undefined : color2 }}>
          <AbsoluteFill style={{ opacity: EASE.cubicInOut(o), transform: `scale(${inn ? 1.03 - 0.03 * o : 1 + 0.02 * (1 - o)})` }}>{children}</AbsoluteFill>
        </AbsoluteFill>
      );
    }
    case "slideBlur":
    case "whip": {
      const e = EASE.quintInOut(p);
      const k = style === "whip" ? 1 : 0.6;
      const x = inn ? (1 - e) * W * k : -e * W * k;
      const blur = Math.sin(Math.PI * p) ** 2 * (style === "whip" ? 40 : 18);
      const o = style === "slideBlur" ? (inn ? ramp(p, 0.1, 0.6) : 1 - ramp(p, 0.4, 0.9)) : 1;
      return <AbsoluteFill style={{ transform: `translateX(${x}px)`, filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined, opacity: o }}>{children}</AbsoluteFill>;
    }
    case "zoomThrough": {
      const e = EASE.quintInOut(p);
      if (!inn) return <AbsoluteFill style={{ transform: `scale(${1 + e * 1.2})`, opacity: 1 - ramp(p, 0.35, 0.7), filter: `blur(${(e * 14).toFixed(1)}px)` }}>{children}</AbsoluteFill>;
      return <AbsoluteFill style={{ transform: `scale(${0.7 + 0.3 * EASE.expoOut(p)})`, opacity: ramp(p, 0.3, 0.65), filter: `blur(${((1 - p) * 10).toFixed(1)}px)` }}>{children}</AbsoluteFill>;
    }
    case "punch": {
      if (!inn) return <AbsoluteFill style={{ transform: `scale(${1 + EASE.in(Math.min(1, p * 2)) * 0.25})`, opacity: p < 0.5 ? 1 : 0 }}>{children}</AbsoluteFill>;
      return <AbsoluteFill style={{ transform: `scale(${1.18 - 0.18 * EASE.expoOut(ramp(p, 0.5, 1))})`, opacity: p >= 0.5 ? 1 : 0 }}>{children}</AbsoluteFill>;
    }
    case "flash": {
      // hard switch at the midpoint through a single accent frame block
      const mid = p > 0.42 && p < 0.58;
      return (
        <AbsoluteFill>
          <AbsoluteFill style={{ opacity: inn ? (p >= 0.5 ? 1 : 0) : p < 0.5 ? 1 : 0 }}>{children}</AbsoluteFill>
          {inn && mid ? <AbsoluteFill style={{ background: color }} /> : null}
        </AbsoluteFill>
      );
    }
    case "circle": {
      if (!inn) return <AbsoluteFill style={{ transform: `scale(${1 - 0.06 * EASE.quintInOut(p)})` }}>{children}</AbsoluteFill>;
      const r = EASE.quintInOut(p) * Math.hypot(W, H) * 0.56;
      const r2 = EASE.quintInOut(ramp(p, 0, 0.82)) * Math.hypot(W, H) * 0.56;
      return (
        <AbsoluteFill>
          <AbsoluteFill style={{ background: color, clipPath: `circle(${r2 + 2}px at 50% 50%)` }} />
          <AbsoluteFill style={{ clipPath: `circle(${Math.max(0, r - 40)}px at 50% 50%)` }}>{children}</AbsoluteFill>
        </AbsoluteFill>
      );
    }
    case "blocks": {
      // four colour bars sweep across, staggered; the next scene is behind the last
      if (!inn) return <AbsoluteFill>{children}</AbsoluteFill>;
      const bars = [color, color2, color, color2];
      const show = ramp(p, 0.55, 0.56);
      return (
        <AbsoluteFill>
          <AbsoluteFill style={{ opacity: show }}>{children}</AbsoluteFill>
          {bars.map((c, i) => {
            const t = ramp(p, i * 0.08, 0.6 + i * 0.08);
            const x = (EASE.quintInOut(t) * 2 - 1) * W * 1.05;
            return <div key={i} style={{ position: "absolute", left: 0, top: (H / 4) * i, width: W, height: H / 4 + 1, background: c, transform: `translateX(${-x}px)` }} />;
          })}
        </AbsoluteFill>
      );
    }
    case "beam": {
      // a line of light crosses the frame; the next scene is revealed behind it
      const x = EASE.quintInOut(p) * (W + 200) - 100;
      if (!inn) return <AbsoluteFill>{children}</AbsoluteFill>;
      return (
        <AbsoluteFill>
          <AbsoluteFill style={{ clipPath: `inset(0 ${Math.max(0, W - x)}px 0 0)` }}>{children}</AbsoluteFill>
          <div style={{ position: "absolute", left: x - 1, top: 0, width: 2, height: H, background: "#fff", boxShadow: `0 0 24px 6px ${color}, 0 0 80px 20px ${color}` }} />
        </AbsoluteFill>
      );
    }
    case "page": {
      const e = EASE.quintInOut(p);
      if (!inn) return <AbsoluteFill style={{ transform: `translateX(${-e * W * 0.28}px)`, filter: `brightness(${1 - e * 0.25})` }}>{children}</AbsoluteFill>;
      return (
        <AbsoluteFill style={{ transform: `translateX(${(1 - e) * W}px)`, boxShadow: "-30px 0 60px rgba(0,0,0,0.18)" }}>{children}</AbsoluteFill>
      );
    }
    case "glitch": {
      const on = inn ? p >= 0.5 : p < 0.5;
      const k = Math.sin(Math.PI * p);
      const slices = 7;
      if (!on) return null;
      if (k < 0.001) return <AbsoluteFill>{children}</AbsoluteFill>;
      return (
        <AbsoluteFill>
          {Array.from({ length: slices }, (_, i) => {
            const dx = (random(`g${i}${Math.floor(p * 12)}`) - 0.5) * 160 * k;
            return (
              <AbsoluteFill key={i} style={{ clipPath: `inset(${(i / slices) * 100}% 0 ${100 - ((i + 1) / slices) * 100}% 0)`, transform: `translateX(${dx}px)`, filter: k > 0.2 ? `drop-shadow(${6 * k}px 0 0 rgba(255,0,60,.7)) drop-shadow(${-6 * k}px 0 0 rgba(0,220,255,.7))` : undefined }}>
                {children}
              </AbsoluteFill>
            );
          })}
        </AbsoluteFill>
      );
    }
    case "flare": {
      const o = inn ? EASE.cubicInOut(ramp(p, 0.3, 0.8)) : 1;
      const k = Math.sin(Math.PI * p);
      return (
        <AbsoluteFill>
          <AbsoluteFill style={{ opacity: o, filter: `brightness(${1 + k * 0.6})` }}>{children}</AbsoluteFill>
          {inn ? (
            <>
              <div style={{ position: "absolute", left: -W * 0.2, top: H * 0.5 - 3, width: W * 1.4, height: 6, background: `linear-gradient(90deg, transparent, ${color} 30%, #fff 50%, ${color} 70%, transparent)`, opacity: k, filter: "blur(2px)", transform: `translateX(${(p - 0.5) * W * 0.6}px)` }} />
              <AbsoluteFill style={{ background: `radial-gradient(60% 10% at ${30 + p * 40}% 50%, ${color}, transparent 70%)`, opacity: k * 0.7, mixBlendMode: "screen" }} />
            </>
          ) : null}
        </AbsoluteFill>
      );
    }
    case "glass": {
      // a tilted slab of glass crosses the frame: behind it the next shot, inside it that shot refracted
      const e = EASE.quintInOut(p);
      if (!inn) return <AbsoluteFill style={{ filter: `brightness(${(1 - 0.18 * e).toFixed(3)})`, transform: `scale(${(1 - 0.03 * e).toFixed(4)})` }}>{children}</AbsoluteFill>;
      const bw = W * 0.2, tilt = H * 0.14;
      const xc = -bw - tilt + e * (W + 2 * bw + 2 * tilt);
      const l = xc - bw / 2, r = xc + bw / 2;
      const poly = (a: number, b: number) => `polygon(${a + tilt}px 0, ${b + tilt}px 0, ${b - tilt}px ${H}px, ${a - tilt}px ${H}px)`;
      return (
        <AbsoluteFill>
          <AbsoluteFill style={{ clipPath: poly(-W, l) }}>{children}</AbsoluteFill>
          <AbsoluteFill style={{ clipPath: poly(l, r) }}>
            <AbsoluteFill style={{ transform: `translateX(${(-bw * 0.22).toFixed(1)}px) scale(1.14)`, transformOrigin: `${xc}px 50%`, filter: "blur(5px) brightness(1.22) saturate(1.35)" }}>{children}</AbsoluteFill>
            <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(255,255,255,.22), rgba(255,255,255,0) 30%, rgba(255,255,255,0) 70%, rgba(255,255,255,.1))` }} />
          </AbsoluteFill>
          <AbsoluteFill style={{ clipPath: poly(l - 1.5, l + 1.5), background: "#fff", opacity: 0.85 }} />
          <AbsoluteFill style={{ clipPath: poly(l - 26, l + 26), background: `linear-gradient(90deg, transparent, ${color}55, transparent)`, opacity: 0.8 }} />
          <AbsoluteFill style={{ clipPath: poly(r - 1, r + 1), background: "#fff", opacity: 0.4 }} />
        </AbsoluteFill>
      );
    }
    case "bloom": {
      // an exposure bloom: the shot overexposes into soft light and the next one resolves out of it
      const k = Math.sin(Math.PI * p);
      if (!inn) {
        const o = ramp(p, 0, 0.5);
        // no backdrop of its own: Remotion may wrap a scene in its exit presentation (at progress 0) from its first frame
        return <AbsoluteFill style={{ opacity: p < 0.5 ? 1 : 0, filter: o > 0.01 ? `brightness(${(1 + 1.4 * o).toFixed(3)}) blur(${(o * 16).toFixed(1)}px)` : undefined, transform: o > 0 ? `scale(${(1 + 0.04 * o).toFixed(4)})` : undefined }}>{children}</AbsoluteFill>;
      }
      const o = 1 - ramp(p, 0.5, 1);
      return (
        <AbsoluteFill>
          <AbsoluteFill style={{ opacity: p >= 0.5 ? 1 : 0, filter: o > 0.01 ? `brightness(${(1 + 1.4 * o).toFixed(3)}) blur(${(o * 16).toFixed(1)}px)` : undefined, transform: `scale(${(1 + 0.05 * o).toFixed(4)})` }}>{children}</AbsoluteFill>
          <AbsoluteFill style={{ background: `radial-gradient(70% 60% at 50% 50%, ${color}, transparent 75%)`, opacity: 0.55 * k }} />
        </AbsoluteFill>
      );
    }
    case "depth": {
      // dolly through: the shot falls back into depth as the next one arrives from in front of the lens
      const e = EASE.quintInOut(p);
      if (!inn) return <AbsoluteFill style={{ transform: e > 0 ? `scale(${(1 - 0.16 * e).toFixed(4)})` : undefined, filter: e > 0.001 ? `blur(${(e * 12).toFixed(1)}px) brightness(${(1 - 0.4 * e).toFixed(3)})` : undefined, opacity: 1 - ramp(p, 0.3, 0.85) }}>{children}</AbsoluteFill>;
      const q = EASE.expoOut(p);
      return <AbsoluteFill style={{ transform: q < 1 ? `scale(${(1.2 - 0.2 * q).toFixed(4)})` : undefined, filter: q < 0.98 ? `blur(${((1 - q) * 18).toFixed(1)}px)` : undefined, opacity: ramp(p, 0.15, 0.6) }}>{children}</AbsoluteFill>;
    }
    case "rise":
    default: {
      const e = EASE.quintInOut(p);
      if (!inn) return <AbsoluteFill style={{ transform: `translateY(${-e * H * 0.12}px)`, opacity: 1 - ramp(p, 0.2, 0.8) }}>{children}</AbsoluteFill>;
      return <AbsoluteFill style={{ transform: `translateY(${(1 - e) * H * 0.2}px)`, opacity: ramp(p, 0.15, 0.6) }}>{children}</AbsoluteFill>;
    }
  }
};

export const tplTransition = (kind: TransitionType, style: TStyle, color: string, color2 = color): { presentation: TransitionPresentation<P>; timing: ReturnType<typeof linearTiming> } => ({
  presentation: { component: Pres, props: { style, color, color2 } },
  timing: linearTiming({ durationInFrames: TRANSITION_FRAMES[kind] }),
});
