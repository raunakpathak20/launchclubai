import { createContext, useContext } from "react";
import type { Brand, Field, FontKey, Footage } from "./types";

/** Fallbacks for Indian scripts (Latin glyphs still come from the brand font). */
const INDIC = "'Noto Sans Devanagari Variable', 'Noto Sans Bengali Variable', 'Noto Sans Tamil Variable', 'Noto Sans Telugu Variable', 'Noto Sans Gujarati Variable'";
export const FONT_FAMILY: Record<FontKey, string> = {
  "Inter Tight": `'Inter Tight Variable', 'Inter Variable', ${INDIC}, system-ui, sans-serif`,
  Geist: `'Geist Variable', 'Inter Variable', ${INDIC}, system-ui, sans-serif`,
  "Instrument Sans": `'Instrument Sans Variable', 'Inter Variable', ${INDIC}, system-ui, sans-serif`,
  Figtree: `'Figtree Variable', 'Inter Variable', ${INDIC}, system-ui, sans-serif`,
  Onest: `'Onest Variable', 'Inter Variable', ${INDIC}, system-ui, sans-serif`,
  Inter: `'Inter Variable', ${INDIC}, system-ui, sans-serif`,
};
export const MONO = "'Geist Mono Variable', ui-monospace, Menlo, monospace";

const hexToRgb = (hex: string) => {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return { r: 0, g: 0, b: 0 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};
export const alpha = (hex: string, a: number) => {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};
export const luminance = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

/** Colours for one "field" (scene background) and the UI that sits on it. */
export type FieldColors = { bg: string; fg: string; muted: string; rule: string; accent: string; dark: boolean };

export const fieldColors = (brand: Brand, field: Field): FieldColors => {
  if (field === "ink") {
    const dark = luminance(brand.ink) < 0.5;
    return { bg: brand.ink, fg: brand.paper, muted: alpha(brand.paper, 0.56), rule: alpha(brand.paper, 0.14), accent: brand.accent, dark };
  }
  if (field === "accent") {
    const dark = luminance(brand.accent) < 0.5;
    return { bg: brand.accent, fg: brand.onAccent, muted: alpha(brand.onAccent, 0.62), rule: alpha(brand.onAccent, 0.18), accent: brand.onAccent, dark };
  }
  const dark = luminance(brand.paper) < 0.5;
  return { bg: brand.paper, fg: brand.ink, muted: alpha(brand.ink, 0.55), rule: alpha(brand.ink, 0.12), accent: brand.accent, dark };
};

export type Theme = { brand: Brand; font: string };
export const ThemeContext = createContext<Theme | null>(null);
export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("ThemeContext missing");
  return ctx;
};

/** Colours of the scene currently being drawn. */
export const FieldContext = createContext<FieldColors | null>(null);
export const useField = () => {
  const ctx = useContext(FieldContext);
  if (!ctx) throw new Error("FieldContext missing");
  return ctx;
};

/** The customer's own footage (pages, uploads, recordings) for footage scenes. */
export const FootageContext = createContext<Footage[]>([]);
export const useFootage = (id?: string) => useContext(FootageContext).find((f) => f.id === id);
