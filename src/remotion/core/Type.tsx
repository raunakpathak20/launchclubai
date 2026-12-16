import React from "react";
import { useCurrentFrame } from "remotion";
import { EASE, tween } from "../motion";
import { useField, useTheme } from "../theme";

/**
 * Editorial headline. Each line rises a short distance from behind a mask:
 * no blur, no rotation, no gradient fill. Restraint is what makes it look
 * art-directed instead of generated. Lines are split on "\n"; words inside a
 * line stagger by ~1 frame so the line reads as one gesture.
 */
export const Headline: React.FC<{
  text: string;
  highlight?: string;
  size: number;
  delay?: number;
  align?: "left" | "center";
  weight?: number;
  color?: string;
  maxWidth?: number | string;
  lineHeight?: number;
}> = ({ text, highlight, size, delay = 0, align = "left", weight = 600, color, maxWidth, lineHeight = 1.02 }) => {
  const frame = useCurrentFrame();
  const { font } = useTheme();
  const field = useField();
  const hl = (highlight ?? "").toLowerCase().trim();
  const lines = text.split("\n");
  let wordIndex = 0;
  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        fontWeight: weight,
        lineHeight,
        letterSpacing: "-0.042em",
        color: color ?? field.fg,
        textAlign: align,
        maxWidth,
        fontFeatureSettings: '"ss01", "cv11"',
      }}
    >
      {lines.map((line, li) => {
        const words = line.split(" ").filter(Boolean);
        const lineHasHl = hl && line.toLowerCase().includes(hl);
        return (
          <div key={li} style={{ display: "block", overflow: "hidden", paddingBottom: "0.1em", marginBottom: "-0.1em" }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start", columnGap: "0.25em" }}>
              {words.map((w, wi) => {
                const i = wordIndex++;
                const start = delay + li * 4 + wi * 1.2;
                const p = tween(frame, [start, start + 18], [0, 1], EASE.expoOut);
                const isHl = lineHasHl && hl.split(" ").includes(w.toLowerCase().replace(/[^\p{L}\p{N}₹$%.]/gu, ""));
                return (
                  <span
                    key={`${li}-${wi}-${i}`}
                    style={{
                      display: "inline-block",
                      transform: `translateY(${(1 - p) * 104}%)`,
                      color: isHl ? field.accent : undefined,
                      willChange: "transform",
                    }}
                  >
                    {w}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Small label above a headline. Sentence case, medium weight, fades in. */
export const Kicker: React.FC<{ text: string; size: number; delay?: number; align?: "left" | "center"; dot?: boolean }> = ({
  text,
  size,
  delay = 0,
  align = "left",
  dot = true,
}) => {
  const frame = useCurrentFrame();
  const { font } = useTheme();
  const field = useField();
  const p = tween(frame, [delay, delay + 14], [0, 1]);
  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        fontWeight: 500,
        letterSpacing: "-0.01em",
        color: field.muted,
        opacity: p,
        transform: `translateY(${(1 - p) * 8}px)`,
        display: "flex",
        alignItems: "center",
        gap: size * 0.5,
        justifyContent: align === "center" ? "center" : "flex-start",
      }}
    >
      {dot ? <span style={{ width: size * 0.42, height: size * 0.42, borderRadius: 99, background: field.accent }} /> : null}
      {text}
    </div>
  );
};

export const Body: React.FC<{ children: React.ReactNode; size: number; delay?: number; align?: "left" | "center"; maxWidth?: number }> = ({
  children,
  size,
  delay = 0,
  align = "left",
  maxWidth,
}) => {
  const frame = useCurrentFrame();
  const { font } = useTheme();
  const field = useField();
  const p = tween(frame, [delay, delay + 16], [0, 1]);
  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        lineHeight: 1.38,
        letterSpacing: "-0.012em",
        color: field.muted,
        textAlign: align,
        maxWidth,
        opacity: p,
        transform: `translateY(${(1 - p) * 10}px)`,
      }}
    >
      {children}
    </div>
  );
};
