import React from "react";
import { useCurrentFrame } from "remotion";
import { EASE, tween } from "../motion";
import { MONO, alpha, luminance, useTheme } from "../theme";

/** Product UI palette — neutral, like real apps (not brand-tinted everywhere). */
export type UiPalette = {
  dark: boolean;
  bg: string;
  surface: string;
  subtle: string;
  border: string;
  text: string;
  text2: string;
  text3: string;
  accent: string;
  onAccent: string;
  success: string;
  successBg: string;
  warn: string;
  warnBg: string;
};

export const useUi = (): UiPalette => {
  const { brand } = useTheme();
  const dark = luminance(brand.paper) < 0.5;
  const onAccent = luminance(brand.accent) > 0.6 ? "#0b0b0c" : "#ffffff";
  return dark
    ? {
        dark,
        bg: "#0d0d0f",
        surface: "#151518",
        subtle: "#1c1c20",
        border: "rgba(255,255,255,0.08)",
        text: "#ededef",
        text2: "rgba(237,237,239,0.62)",
        text3: "rgba(237,237,239,0.38)",
        accent: brand.accent,
        onAccent,
        success: "#3ecf8e",
        successBg: "rgba(62,207,142,0.12)",
        warn: "#f5a524",
        warnBg: "rgba(245,165,36,0.12)",
      }
    : {
        dark,
        bg: "#ffffff",
        surface: "#ffffff",
        subtle: "#f6f6f4",
        border: "rgba(15,15,20,0.09)",
        text: "#121316",
        text2: "rgba(18,19,22,0.62)",
        text3: "rgba(18,19,22,0.4)",
        accent: brand.accent,
        onAccent,
        success: "#0f9f6e",
        successBg: "#e7f6ef",
        warn: "#b7791f",
        warnBg: "#fdf3e1",
      };
};

/** Realistic, layered drop shadow (no coloured glow). */
export const shadow = (dark: boolean, k = 1) =>
  dark
    ? `0 1px 0 rgba(255,255,255,0.04) inset, 0 ${2 * k}px ${4 * k}px rgba(0,0,0,0.3), 0 ${12 * k}px ${32 * k}px rgba(0,0,0,0.45), 0 ${40 * k}px ${80 * k}px rgba(0,0,0,0.35)`
    : `0 ${1 * k}px ${2 * k}px rgba(16,18,24,0.06), 0 ${6 * k}px ${16 * k}px rgba(16,18,24,0.06), 0 ${24 * k}px ${60 * k}px rgba(16,18,24,0.1)`;

/** Minimal desktop app window: hairline border, quiet title bar. */
export const Window: React.FC<{
  w: number;
  h: number;
  title?: string;
  children: React.ReactNode;
  radius?: number;
  bar?: boolean;
  style?: React.CSSProperties;
}> = ({ w, h, title, children, radius = 14, bar = true, style }) => {
  const ui = useUi();
  const { font } = useTheme();
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: radius,
        background: ui.bg,
        border: `1px solid ${ui.border}`,
        boxShadow: shadow(ui.dark, 1.4),
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        fontFamily: font,
        color: ui.text,
        position: "relative",
        ...style,
      }}
    >
      {bar ? (
        <div style={{ height: 44, flexShrink: 0, display: "flex", alignItems: "center", padding: "0 16px", gap: 8, borderBottom: `1px solid ${ui.border}`, background: ui.dark ? "#111113" : "#fbfbfa" }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 12, height: 12, borderRadius: 99, background: ui.dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)" }} />
          ))}
          {title ? <span style={{ margin: "0 auto", fontSize: 14, color: ui.text3, fontWeight: 500, transform: "translateX(-26px)" }}>{title}</span> : null}
        </div>
      ) : null}
      <div style={{ flex: 1, position: "relative", minHeight: 0 }}>{children}</div>
    </div>
  );
};

/** Text that types itself between frames [start, end]. Shows a blinking caret while focused. */
export const Typed: React.FC<{ text: string; start: number; cps?: number; caret?: boolean; focusUntil?: number; style?: React.CSSProperties }> = ({
  text,
  start,
  cps = 22,
  caret = true,
  focusUntil,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor(((frame - start) / 30) * cps)));
  const done = n >= text.length;
  const end = start + (text.length / cps) * 30;
  const showCaret = caret && frame >= start - 6 && frame < (focusUntil ?? end + 18);
  const blink = done ? Math.floor(frame / 15) % 2 === 0 : true;
  return (
    <span style={{ whiteSpace: "pre", ...style }}>
      {text.slice(0, n)}
      {showCaret && blink ? <span style={{ display: "inline-block", width: "0.07em", minWidth: 2, height: "1.1em", background: "currentColor", verticalAlign: "-0.18em", marginLeft: 1 }} /> : null}
    </span>
  );
};
export const typedEnd = (text: string, start: number, cps = 22) => start + (text.length / cps) * 30;

/** Button with idle → pressed → loading → success states. */
export const Button: React.FC<{
  label: string;
  pressAt?: number;
  loadFor?: number;
  successLabel?: string;
  w?: number | string;
  h?: number;
  size?: number;
  variant?: "primary" | "secondary";
}> = ({ label, pressAt = 1e9, loadFor = 24, successLabel, w = "100%", h = 52, size = 17, variant = "primary" }) => {
  const frame = useCurrentFrame();
  const ui = useUi();
  const d = frame - pressAt;
  const pressed = d >= 0 && d < 6 ? Math.sin((d / 6) * Math.PI) : 0;
  const loading = d >= 4 && d < 4 + loadFor;
  const success = successLabel && d >= 4 + loadFor;
  const sp = success ? tween(d, [4 + loadFor, 4 + loadFor + 10], [0, 1]) : 0;
  const bg = success ? ui.success : variant === "primary" ? ui.accent : ui.subtle;
  const fg = success ? "#fff" : variant === "primary" ? ui.onAccent : ui.text;
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: 10,
        background: bg,
        color: fg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: "-0.01em",
        transform: `scale(${1 - pressed * 0.025})`,
        boxShadow: variant === "primary" ? `0 1px 0 rgba(255,255,255,0.18) inset, 0 1px 2px rgba(0,0,0,0.12)` : `inset 0 0 0 1px ${ui.border}`,
        filter: pressed ? "brightness(0.94)" : undefined,
        transition: "none",
      }}
    >
      {loading ? <Spinner size={size * 1.1} color={fg} /> : success ? (
        <>
          <CheckDraw size={size * 1.15} color="#fff" progress={sp} />
          <span style={{ opacity: sp }}>{successLabel}</span>
        </>
      ) : (
        label
      )}
    </div>
  );
};

export const Spinner: React.FC<{ size: number; color: string }> = ({ size, color }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${frame * 24}deg)` }}>
      <circle cx="12" cy="12" r="9" fill="none" stroke={alpha(color.startsWith("#") ? color : "#ffffff", 0.25)} strokeWidth="2.6" />
      <path d="M12 3 a9 9 0 0 1 9 9" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
};

/** Check mark that draws itself. */
export const CheckDraw: React.FC<{ size: number; color: string; progress: number; circle?: string }> = ({ size, color, progress, circle }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    {circle ? <circle cx="12" cy="12" r="11" fill={circle} transform={`scale(${0.6 + 0.4 * Math.min(1, progress * 1.6)})`} style={{ transformOrigin: "12px 12px" }} /> : null}
    <path d="M6.5 12.5 L10.2 16 L17.5 8.5" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="17" strokeDashoffset={17 * (1 - progress)} />
  </svg>
);

/** Status pill e.g. Succeeded / Processing. */
export const Pill: React.FC<{ tone: "success" | "warn" | "neutral" | "accent"; children: React.ReactNode; size?: number }> = ({ tone, children, size = 13 }) => {
  const ui = useUi();
  const map = {
    success: [ui.successBg, ui.success],
    warn: [ui.warnBg, ui.warn],
    neutral: [ui.subtle, ui.text2],
    accent: [alpha(ui.accent, ui.dark ? 0.18 : 0.12), ui.dark ? ui.accent : ui.accent],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: `${size * 0.25}px ${size * 0.6}px`, borderRadius: 6, background: bg, color: fg, fontSize: size, fontWeight: 600, whiteSpace: "nowrap" }}>
      <span style={{ width: size * 0.45, height: size * 0.45, borderRadius: 9, background: fg }} />
      {children}
    </span>
  );
};

export const Mono: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <span style={{ fontFamily: MONO, fontFeatureSettings: '"zero"', ...style }}>{children}</span>
);

/** Number that counts up with an expo ease. Keeps prefix/suffix and separators. */
export const CountUp: React.FC<{ value: string; start: number; dur?: number; indian?: boolean }> = ({ value, start, dur = 36, indian }) => {
  const frame = useCurrentFrame();
  const m = value.match(/^([^0-9\-]*)(-?[0-9][0-9,]*\.?[0-9]*)(.*)$/);
  if (!m) return <>{value}</>;
  const n = parseFloat(m[2].replace(/,/g, ""));
  const dec = m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const p = tween(frame, [start, start + dur], [0, 1], EASE.expoOut);
  const cur = n * p;
  const fmt = m[2].includes(",")
    ? cur.toLocaleString(indian ? "en-IN" : "en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })
    : cur.toFixed(dec);
  return (
    <span style={{ fontVariantNumeric: "tabular-nums" }}>
      {m[1]}
      {fmt}
      {m[3]}
    </span>
  );
};

/** Appear helper: fade + small rise. */
export const useAppear = (start: number, dist = 10, dur = 14) => {
  const frame = useCurrentFrame();
  const p = tween(frame, [start, start + dur], [0, 1], EASE.expoOut);
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)` } as React.CSSProperties;
};
