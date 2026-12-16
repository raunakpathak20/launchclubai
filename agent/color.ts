/**
 * Colour parsing for design tokens: hex, rgb(), hsl(), oklch(), oklab(), and the bare "H S% L%" /
 * "L C H" channel lists that shadcn-style CSS variables use. Everything becomes #RRGGBB.
 */
export type RGB = { r: number; g: number; b: number };

const clamp = (n: number, a = 0, b = 255) => Math.min(b, Math.max(a, n));
export const toHex = ({ r, g, b }: RGB) => "#" + [r, g, b].map((n) => Math.round(clamp(n)).toString(16).padStart(2, "0")).join("").toUpperCase();

export const hexToRgb = (hex: string): RGB => {
  let h = hex.replace("#", "").trim();
  if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

const hslToRgb = (h: number, s: number, l: number): RGB => {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 };
};

const linToSrgb = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055) * 255;
const oklabToRgb = (L: number, a: number, b: number): RGB => {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  return {
    r: linToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: linToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: linToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
};

const num = (s: string, pct = 1) => (s.endsWith("%") ? (parseFloat(s) / 100) * pct : parseFloat(s));
const NAMED: Record<string, string> = { white: "#FFFFFF", black: "#000000", red: "#FF0000", blue: "#0000FF", green: "#008000", orange: "#FFA500", purple: "#800080", transparent: "" };

/** Parse a CSS colour (or a bare channel list from a CSS variable). Undefined when it is not a colour. */
export const parseColor = (raw: string | undefined | null): string | undefined => {
  if (!raw) return undefined;
  let v = raw.trim().replace(/\s*!important$/, "").replace(/;$/, "");
  if (NAMED[v.toLowerCase()] !== undefined) return NAMED[v.toLowerCase()] || undefined;
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return toHex(hexToRgb(v));
  const fnm = v.match(/^(rgba?|hsla?|oklch|oklab)\(([^)]*)\)$/i);
  let fn = fnm?.[1].toLowerCase();
  let body = fnm?.[2];
  // shadcn: "222.2 84% 4.9%" (HSL) or "0.21 0.006 285.88" (OKLCH channels)
  if (!fn && /^-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%(\s*\/\s*[\d.%]+)?$/.test(v)) (fn = "hsl"), (body = v);
  if (!fn && /^0?\.\d+\s+0?\.\d+\s+[\d.]+$/.test(v)) (fn = "oklch"), (body = v);
  if (!fn || !body) return undefined;
  const parts = body.replace(/\//g, " ").replace(/,/g, " ").split(/\s+/).filter(Boolean);
  if (parts.length < 3) return undefined;
  if (parts.length > 3 && /^(0|0?\.0+|0%)$/.test(parts[3])) return undefined; // fully transparent
  try {
    if (fn.startsWith("rgb")) return toHex({ r: num(parts[0], 255), g: num(parts[1], 255), b: num(parts[2], 255) });
    if (fn.startsWith("hsl")) return toHex(hslToRgb(parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])));
    if (fn === "oklch") {
      const L = num(parts[0], 1), C = num(parts[1], 0.4), H = (parseFloat(parts[2]) * Math.PI) / 180;
      return toHex(oklabToRgb(L, C * Math.cos(H), C * Math.sin(H)));
    }
    if (fn === "oklab") return toHex(oklabToRgb(num(parts[0], 1), num(parts[1], 0.4), num(parts[2], 0.4)));
  } catch {
    return undefined;
  }
  return undefined;
};

/** 0..1 relative luminance (WCAG). */
export const luminance = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  const f = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** Colourfulness 0..1 (HSV saturation weighted by value): greys, black and white score ~0. */
export const chroma = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return (mx - mn) / 255;
};
export const isNeutral = (hex: string) => chroma(hex) < 0.14;
export const distance = (a: string, b: string) => {
  const x = hexToRgb(a), y = hexToRgb(b);
  return Math.hypot(x.r - y.r, x.g - y.g, x.b - y.b);
};
/** Readable text colour on a background. */
/** Readable text colour on a background (white wins at 3:1, the large-text bar that film type always meets). */
export const onColor = (bg: string) => (contrast(bg, "#FFFFFF") >= Math.min(3, contrast(bg, "#0B0B0C")) ? "#FFFFFF" : "#0B0B0C");
