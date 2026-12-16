import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { EASE, tween } from "../motion";
import { useTheme } from "../theme";
import { asset } from "../asset";
import type { MarkStyle } from "../types";

/**
 * Geometric brand symbols — flat, single-colour, drawn as a designer would
 * (no gradient app-icon tiles). Each animates its own build when `animate`.
 */
export const Mark: React.FC<{ size: number; color: string; style?: MarkStyle; start?: number; animate?: boolean }> = ({
  size,
  color,
  style,
  start = 0,
  animate = false,
}) => {
  const frame = useCurrentFrame();
  const { brand } = useTheme();
  const kind = style ?? brand.mark;
  const p = (i: number, n = 1) => (animate ? tween(frame, [start + i * 3, start + i * 3 + 16], [0, 1], EASE.expoOut) * n : n);
  if (brand.logoUrl) return <Img src={asset(brand.logoUrl)} style={{ width: size, height: size, objectFit: "contain" }} />;
  switch (kind) {
    case "stripes":
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${6 + i * 10} 34 L${16 + i * 10} 6 L${22 + i * 10} 6 L${12 + i * 10} 34 Z`} fill={color} opacity={p(i)} transform={`translate(0 ${(1 - p(i)) * 8})`} />
          ))}
        </svg>
      );
    case "orbit":
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          <circle cx="20" cy="20" r={13 * p(0)} fill="none" stroke={color} strokeWidth="5" />
          <circle cx={20 + 13 * Math.cos(-0.8 + (1 - p(1)) * 2)} cy={20 + 13 * Math.sin(-0.8 + (1 - p(1)) * 2)} r={5.5 * p(1)} fill={color} />
        </svg>
      );
    case "wave":
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          {[10, 22, 30, 18, 8].map((h, i) => (
            <rect key={i} x={5 + i * 6.4} y={20 - (h * p(i)) / 2} width="4" height={h * p(i)} rx="2" fill={color} />
          ))}
        </svg>
      );
    case "notch":
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          <path d={`M20 4 A16 16 0 1 0 36 20 L20 20 Z`} fill={color} transform={`rotate(${(1 - p(0)) * -90} 20 20)`} opacity={p(0)} />
        </svg>
      );
    case "grid":
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i % 2 ? 22 : 4} y={i > 1 ? 22 : 4} width="14" height="14" rx={i === 3 ? 7 : 2} fill={color} transform={`scale(${p(i)})`} style={{ transformOrigin: `${i % 2 ? 29 : 11}px ${i > 1 ? 29 : 11}px` }} />
          ))}
        </svg>
      );
    case "cut":
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          <path d="M4 4 H24 V16 H36 V36 H4 Z" fill={color} transform={`translate(0 ${(1 - p(0)) * 10})`} opacity={p(0)} />
          <rect x="27" y="4" width="9" height="9" fill={color} opacity={p(1)} transform={`translate(${(1 - p(1)) * 8} ${-(1 - p(1)) * 8})`} />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 40 40">
          <path d="M20 3 L23.5 16.5 L37 20 L23.5 23.5 L20 37 L16.5 23.5 L3 20 L16.5 16.5 Z" fill={color} transform={`scale(${p(0)}) rotate(${(1 - p(0)) * -45} 20 20)`} style={{ transformOrigin: "20px 20px" }} />
        </svg>
      );
  }
};

/** Mark + name lock-up. */
export const Wordmark: React.FC<{ size: number; color: string; animate?: boolean; start?: number }> = ({ size, color, animate = false, start = 0 }) => {
  const frame = useCurrentFrame();
  const { brand, font } = useTheme();
  const p = animate ? tween(frame, [start + 6, start + 24], [0, 1], EASE.expoOut) : 1;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.32 }}>
      <Mark size={size} color={color} animate={animate} start={start} />
      <div style={{ overflow: "hidden", paddingBottom: "0.08em" }}>
        <div
          style={{
            fontFamily: font,
            fontWeight: 620,
            fontSize: size * 0.92,
            letterSpacing: "-0.045em",
            color,
            transform: `translateY(${(1 - p) * 105}%)`,
            lineHeight: 1,
          }}
        >
          {brand.name}
        </div>
      </div>
    </div>
  );
};
