/**
 * The product's design system, read from two places and merged:
 *   1. the code: Tailwind (v3 config and v4 @theme), CSS custom properties (shadcn and friends),
 *      theme files, next/font, @fontsource, @font-face, logo files, the web manifest;
 *   2. the running app (optional): computed styles in a real browser, colours weighted by where
 *      they appear (primary buttons and links count, greys do not), fonts by how much text uses them,
 *      the @font-face files the app actually loads, and the logo in the header.
 * Writes launchcut/brand.json, copies the logo and the font files into launchcut/assets/, and renders
 * a brand sheet so the agent can check it by eye. Films and carousels use it as their defaults.
 */
import path from "node:path";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { loadChromium } from "../server/browser";
import { NM, type Project } from "./project";
import { chroma, contrast, distance, isNeutral, luminance, onColor, parseColor } from "./color";
import { contextFor, open, type Common } from "./capture";
import type { BrandKit } from "./brandkit";
export { readBrand, type BrandKit, type FontFile } from "./brandkit";

/* ------------------------------------------------------------------ code */

const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", ".nuxt", ".svelte-kit", ".output", "out", "coverage", "launchcut", ".cache", ".turbo", ".vercel", "vendor", "target", "Pods", ".expo", ".idea", ".vscode", "__pycache__", ".venv", "venv"]);
const walk = (root: string, max = 6000) => {
  const out: string[] = [];
  const go = (d: string, depth: number) => {
    if (depth > 7 || out.length > max) return;
    let ents: import("node:fs").Dirent[] = [];
    try {
      ents = readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of ents) {
      if (e.name.startsWith(".") && e.name !== ".storybook") continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!SKIP.has(e.name)) go(f, depth + 1);
      } else out.push(f);
    }
  };
  go(root, 0);
  return out;
};
const read = (f: string) => {
  try {
    return statSync(f).size < 1_500_000 ? readFileSync(f, "utf8") : "";
  } catch {
    return "";
  }
};
const slug = (s: string) => s.toLowerCase().trim().replace(/['"]/g, "").replace(/[_\s]+/g, "-");
const titleCase = (s: string) => s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const firstFamily = (stack?: string) => {
  const f = (stack ?? "").split(",")[0]?.trim().replace(/^['"]|['"]$/g, "");
  if (!f || /^(var\(|ui-|system-ui|-apple-system|sans-serif|serif|monospace|inherit|initial|BlinkMacSystemFont)/i.test(f)) return undefined;
  return f.replace(/^__(.+?)_[0-9a-f]{4,}$/i, "$1").replace(/_Fallback.*$/i, "").replace(/_/g, " ").trim();
};

type Token = { name: string; value: string; file: string; dark: boolean };
type CodeScan = {
  tokens: Token[];
  fonts: { family: string; role?: "display" | "text" | "mono"; from: string }[];
  faces: { family: string; file: string; weight?: string; style?: string }[];
  logos: string[];
  name?: string;
  tagline?: string;
  url?: string;
  themeColor?: string;
};

const scanCode = (root: string): CodeScan => {
  const files = walk(root);
  const res: CodeScan = { tokens: [], fonts: [], faces: [], logos: [] };
  const rel = (f: string) => path.relative(root, f);
  // package.json: name, description, homepage, font packages
  const pkgF = path.join(root, "package.json");
  if (existsSync(pkgF)) {
    try {
      const pkg = JSON.parse(read(pkgF));
      if (pkg.name && !/^(app|web|frontend|client|my-app|vite-project|next-app)$/i.test(pkg.name)) res.name = titleCase(String(pkg.name).replace(/^@[^/]+\//, ""));
      if (pkg.description) res.tagline = pkg.description;
      if (pkg.homepage) res.url = String(pkg.homepage).replace(/^https?:\/\//, "").replace(/\/$/, "");
      for (const d of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
        const m = d.match(/^@fontsource(?:-variable)?\/(.+)$/);
        if (m) res.fonts.push({ family: titleCase(m[1]), from: `package.json ${d}` });
        if (d === "geist") res.fonts.push({ family: "Geist", from: "package.json geist" });
      }
    } catch {
      /* not json */
    }
  }
  for (const f of files) {
    const ext = path.extname(f).toLowerCase();
    const base = path.basename(f).toLowerCase();
    // logo files
    if (/\.(svg|png|webp)$/.test(ext) && /(logo|wordmark|brand|logomark|icon|favicon|mark)/.test(base) && !/(apple-touch|mstile|android-chrome|og-|social|banner)/.test(base) && /(public|assets|static|images|img|src|app)/.test(rel(f))) res.logos.push(f);
    if (/\.(woff2?|ttf|otf)$/.test(ext) && !/node_modules/.test(f)) res.faces.push({ family: titleCase(base.replace(/\.(woff2?|ttf|otf)$/, "").replace(/[-_](regular|bold|medium|semibold|light|black|thin|variable|vf|italic|\d{3}|latin.*|wght.*)+$/gi, "")), file: f });
    if (base === "manifest.json" || base === "site.webmanifest" || base === "manifest.webmanifest") {
      try {
        const m = JSON.parse(read(f));
        res.name ??= m.name || m.short_name;
        res.themeColor ??= parseColor(m.theme_color);
      } catch {
        /* skip */
      }
    }
    if (![".css", ".scss", ".sass", ".less", ".pcss", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".html", ".vue", ".svelte", ".astro", ".json", ".dart"].includes(ext)) continue;
    const src = read(f);
    if (!src) continue;
    // CSS custom properties, with dark-mode blocks flagged
    if ([".css", ".scss", ".sass", ".less", ".pcss", ".vue", ".svelte", ".astro", ".html"].includes(ext)) {
      for (const blk of src.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
        const sel = blk[1];
        const dark = /\.dark|dark\b|\[data-theme=["']?dark|prefers-color-scheme:\s*dark/.test(sel);
        for (const m of blk[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) res.tokens.push({ name: m[1].toLowerCase(), value: m[2].trim(), file: rel(f), dark });
        const ff = blk[2].match(/font-family\s*:\s*([^;]+);/);
        if (ff && /(^|[\s,])(html|body|:root|h1|h2|code|pre)\b/.test(sel)) {
          const fam = firstFamily(ff[1]);
          if (fam) res.fonts.push({ family: fam, role: /h1|h2/.test(sel) ? "display" : /code|pre/.test(sel) ? "mono" : "text", from: `${rel(f)} ${sel.trim().slice(0, 30)}` });
        }
      }
      for (const m of src.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
        const fam = m[1].match(/font-family\s*:\s*([^;]+);/)?.[1];
        const url = m[1].match(/url\(\s*['"]?([^'")]+\.(?:woff2?|ttf|otf))/)?.[1];
        if (!fam || !url || /^https?:/.test(url)) continue;
        const file = url.startsWith("/") ? [path.join(root, "public", url), path.join(root, url)].find(existsSync) : path.resolve(path.dirname(f), url);
        if (file && existsSync(file)) res.faces.push({ family: firstFamily(fam) ?? fam, file, weight: m[1].match(/font-weight\s*:\s*([^;]+);/)?.[1].trim(), style: m[1].match(/font-style\s*:\s*([^;]+);/)?.[1].trim() });
      }
    }
    if ([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"].includes(ext)) {
      // next/font
      const g = src.match(/import\s*\{([^}]+)\}\s*from\s*["']next\/font\/google["']/);
      if (g) for (const n of g[1].split(",").map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) res.fonts.push({ family: n.replace(/_/g, " "), role: /mono/i.test(n) ? "mono" : undefined, from: `${rel(f)} next/font/google` });
      if (/from\s*["']geist\/font\/sans["']/.test(src)) res.fonts.push({ family: "Geist", from: `${rel(f)} geist/font` });
      for (const m of src.matchAll(/localFont\(\s*\{[\s\S]*?src\s*:\s*["']([^"']+)["']/g)) {
        const file = path.resolve(path.dirname(f), m[1]);
        if (existsSync(file)) res.faces.push({ family: titleCase(path.basename(file).replace(/\.\w+$/, "").replace(/[-_](regular|variable|vf).*$/i, "")), file });
      }
      // tailwind v3 config and theme objects: primary/brand/accent colours, fontFamily
      if (/tailwind\.config|theme|tokens|colors?\.(t|j)s/.test(base)) {
        for (const m of src.matchAll(/["']?(primary|brand|accent|secondary|background|foreground)["']?\s*:\s*\{?\s*(?:DEFAULT\s*:\s*)?["'](#[0-9a-fA-F]{3,8}|(?:rgb|hsl|oklch)a?\([^)]*\))["']/g)) res.tokens.push({ name: m[1].toLowerCase(), value: m[2], file: rel(f), dark: false });
        const ff = src.match(/fontFamily\s*:\s*\{([\s\S]*?)\}/);
        if (ff) for (const m of ff[1].matchAll(/(sans|display|heading|body|mono)\s*:\s*\[\s*["']([^"']+)["']/g)) res.fonts.push({ family: m[2], role: m[1] === "mono" ? "mono" : m[1] === "display" || m[1] === "heading" ? "display" : "text", from: `${rel(f)} fontFamily.${m[1]}` });
      }
    }
    if (ext === ".dart" && /theme|color/.test(base)) for (const m of src.matchAll(/(primary|brand|accent)\w*\s*[:=]\s*(?:const\s+)?Color\(0x([0-9a-fA-F]{8})\)/g)) res.tokens.push({ name: m[1].toLowerCase(), value: `#${m[2].slice(2)}`, file: rel(f), dark: false });
    if (ext === ".html") {
      res.themeColor ??= parseColor(src.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)/)?.[1]);
      res.tagline ??= src.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/)?.[1];
      res.name ??= src.match(/<title>([^<|–—-]+)/)?.[1]?.trim();
    }
  }
  return res;
};

/** Pick a token by name, light-mode first. */
const token = (scan: CodeScan, names: string[], ok: (hex: string) => boolean = () => true): { hex: string; t: Token } | undefined => {
  for (const dark of [false, true])
    for (const n of names)
      for (const t of scan.tokens.filter((x) => x.dark === dark && (x.name === n || x.name === `color-${n}` || x.name === `${n}-color`))) {
        let v = t.value;
        const ref = v.match(/^var\(--([\w-]+)\)/);
        if (ref) v = scan.tokens.find((x) => x.name === ref[1].toLowerCase())?.value ?? v;
        const hex = parseColor(v);
        if (hex && ok(hex)) return { hex, t };
      }
  return undefined;
};

/* ------------------------------------------------------------------ live */

type Live = {
  title: string;
  description?: string;
  themeColor?: string;
  bg: string;
  text: string;
  heading?: { family: string; weight: string; tracking: string };
  families: { family: string; chars: number; role: string }[];
  accents: { color: string; score: number; where: string }[];
  radius: number[];
  faces: { family: string; src: string[]; weight?: string; style?: string }[];
  logo?: { svg?: string; src?: string; box: { x: number; y: number; width: number; height: number } };
};

/** Runs in the page. Self-contained: no closures over Node code. */
const LIVE_SCAN = `(() => {
  const toHex = (c) => {
    const m = c && c.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    if (p.length > 3 && p[3] < 0.5) return null;
    return "#" + p.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase();
  };
  const fam = (s) => (s || "").split(",")[0].trim().replace(/^['"]|['"]$/g, "").replace(/^__(.+?)_[0-9a-f]{4,}$/i, "$1").replace(/_Fallback.*$/i, "").replace(/_/g, " ");
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.1 && r.bottom > 0 && r.top < innerHeight * 3; };
  const bgOf = (el) => { while (el) { const c = toHex(getComputedStyle(el).backgroundColor); if (c) return c; el = el.parentElement; } return "#FFFFFF"; };
  const CTX = { logo: 5, brand: 5, primary: 4, cta: 4, hero: 3, btn: 3, button: 3, accent: 3, active: 2, selected: 2, badge: 2, chip: 2, tag: 1, link: 2, nav: 1 };
  const ctxScore = (el) => { const s = ((el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className) + " " + el.id + " " + (el.getAttribute("data-variant") || "") + " " + el.tagName).toLowerCase(); let best = 0; for (const k in CTX) if (s.includes(k)) best = Math.max(best, CTX[k]); return best; };
  const acc = {};
  const sat = (c) => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (Math.max(r, g, b) - Math.min(r, g, b)) / 255; };
  const add = (c, w, where) => { if (!c) return; const k = sat(c); if (k < 0.2) return; const a = acc[c] || (acc[c] = { color: c, score: 0, where }); a.score += w * k * k; };
  const chars = {};
  const radius = [];
  const els = Array.from(document.querySelectorAll("body *")).slice(0, 6000);
  for (const el of els) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const area = Math.min(r.width * r.height, 200000);
    const tag = el.tagName;
    const clickable = tag === "BUTTON" || tag === "A" || el.getAttribute("role") === "button" || (tag === "INPUT" && /submit|button/.test(el.type));
    const ctx = ctxScore(el) + (clickable ? 2 : 0);
    const bg = toHex(s.backgroundColor);
    if (bg && ctx) add(bg, (1 + ctx) * Math.sqrt(area) * (clickable ? 2 : 1), tag.toLowerCase());
    if (clickable || ctx >= 2) add(toHex(s.color), (1 + ctx) * 6 * Math.min(40, (el.textContent || "").trim().length), tag.toLowerCase() + " text");
    if (tag === "svg" || tag === "path") { const f = toHex(s.fill) ; if (f && ctx) add(f, (1 + ctx) * Math.sqrt(area), "svg"); }
    if (clickable && bg) { const br = parseFloat(s.borderTopLeftRadius); if (!isNaN(br)) radius.push(br); }
    if (/card|panel|tile/i.test(el.className) || (bg && area > 20000 && parseFloat(s.borderTopLeftRadius) > 0)) { const br = parseFloat(s.borderTopLeftRadius); if (br > 0) radius.push(br); }
    // text usage per family
    let own = 0;
    for (const n of el.childNodes) if (n.nodeType === 3) own += n.textContent.trim().length;
    if (own) { const f = fam(s.fontFamily); const role = /^H[1-3]$/.test(tag) || parseFloat(s.fontSize) >= 28 ? "display" : /CODE|PRE|KBD/.test(tag) || /mono/i.test(f) ? "mono" : "text"; const k = f + "|" + role; chars[k] = (chars[k] || 0) + own * (role === "display" ? 6 : 1); }
  }
  const h = document.querySelector("h1, h2, [class*=title]");
  const hs = h ? getComputedStyle(h) : null;
  const faces = [];
  for (const sh of Array.from(document.styleSheets)) {
    let rules = [];
    try { rules = Array.from(sh.cssRules || []); } catch (e) { continue; }
    const walk = (rs) => { for (const r of rs) { if (r.type === 5) { const src = r.style.getPropertyValue("src"); const urls = Array.from(src.matchAll(/url\\(["']?([^"')]+)["']?\\)/g)).map((m) => new URL(m[1], sh.href || location.href).href); faces.push({ family: fam(r.style.getPropertyValue("font-family")), src: urls, weight: r.style.getPropertyValue("font-weight"), style: r.style.getPropertyValue("font-style") }); } else if (r.cssRules) walk(Array.from(r.cssRules)); } };
    walk(rules);
  }
  let logo;
  const cands = Array.from(document.querySelectorAll("header img, header svg, nav img, nav svg, a[href='/'] img, a[href='/'] svg, [class*=logo] img, [class*=logo] svg, img[alt*=logo i], svg[class*=logo i], [class*=logo]"));
  for (const el of cands) {
    const r = el.getBoundingClientRect();
    if (r.top > 160 || r.width < 16 || r.height < 12 || r.width > 420 || !vis(el)) continue;
    if (el.tagName === "svg") { const c = el.cloneNode(true); c.setAttribute("width", r.width); c.setAttribute("height", r.height); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); const col = getComputedStyle(el).color; logo = { svg: c.outerHTML.replace(/currentColor/g, col), box: { x: r.x, y: r.y, width: r.width, height: r.height } }; break; }
    if (el.tagName === "IMG") { logo = { src: el.currentSrc || el.src, box: { x: r.x, y: r.y, width: r.width, height: r.height } }; break; }
    logo = { box: { x: r.x, y: r.y, width: r.width, height: r.height } }; break;
  }
  const meta = (n) => { const m = document.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute("content") : undefined; };
  return {
    title: document.title, description: meta("description"), themeColor: meta("theme-color"),
    bg: bgOf(document.elementFromPoint(innerWidth / 2, Math.min(innerHeight - 5, 400)) || document.body), text: toHex(getComputedStyle(document.body).color) || "#111111",
    heading: hs ? { family: fam(hs.fontFamily), weight: hs.fontWeight, tracking: hs.letterSpacing } : undefined,
    families: Object.entries(chars).map(([k, n]) => ({ family: k.split("|")[0], role: k.split("|")[1], chars: n })).sort((a, b) => b.chars - a.chars).slice(0, 12),
    accents: Object.values(acc).sort((a, b) => b.score - a.score).slice(0, 24),
    radius, faces, logo,
  };
})()`;

const scanLive = async (p: Project, c: Common, routes: string[]) => {
  const chromium = loadChromium();
  const browser = await chromium.launch();
  try {
    const ctx = await contextFor(browser, p, c, false);
    const page = await ctx.newPage();
    const results: Live[] = [];
    let logoPng: Buffer | undefined;
    for (const r of routes) {
      await open(page, new URL(r, c.base_url).href, c);
      const live = (await page.evaluate(LIVE_SCAN)) as Live;
      results.push(live);
      if (!logoPng && live.logo && !live.logo.svg && !live.logo.src) {
        const b = live.logo.box;
        logoPng = await page.screenshot({ clip: { x: b.x - 2, y: b.y - 2, width: b.width + 4, height: b.height + 4 }, omitBackground: true }).catch(() => undefined);
      }
    }
    // font files and logo image, fetched with the app's own session
    const fetchBin = async (url: string) => {
      const res = await page.request.get(url).catch(() => undefined);
      return res && res.ok() ? Buffer.from(await res.body()) : undefined;
    };
    return { results, fetchBin, logoPng, close: () => browser.close() };
  } catch (e) {
    await browser.close();
    throw e;
  }
};

/* --------------------------------------------------------------- fonts */

const GOOGLE_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
/** Latin woff2 files for a Google Font (variable weight range when there is one). */
const googleFont = async (family: string): Promise<{ url: string; weight: string; style: string }[]> => {
  const q = encodeURIComponent(family).replace(/%20/g, "+");
  for (const spec of [`:ital,wght@0,100..900`, `:wght@100..900`, `:wght@300;400;500;600;700;800`, ""]) {
    const res = await fetch(`https://fonts.googleapis.com/css2?family=${q}${spec}&display=swap`, { headers: { "user-agent": GOOGLE_UA } }).catch(() => undefined);
    if (!res?.ok) continue;
    const css = await res.text();
    const out: { url: string; weight: string; style: string }[] = [];
    for (const m of css.matchAll(/\/\*\s*latin\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)) {
      const url = m[1].match(/url\(([^)]+)\)/)?.[1];
      if (url) out.push({ url, weight: m[1].match(/font-weight:\s*([^;]+);/)?.[1] ?? "400", style: m[1].match(/font-style:\s*([^;]+);/)?.[1] ?? "normal" });
    }
    if (out.length) return out;
  }
  return [];
};

/** Variable (or 400-700) latin files of an @fontsource package installed in the product or in LaunchCut. */
const fontsource = (family: string, roots: string[]) => {
  const s = slug(family);
  for (const r of roots)
    for (const pkg of [`@fontsource-variable/${s}`, `@fontsource/${s}`]) {
      const dir = path.join(r, "node_modules", pkg, "files");
      if (!existsSync(dir)) continue;
      const files = readdirSync(dir).filter((f) => f.endsWith(".woff2") && /-latin-/.test(f) && !/-ext-/.test(f));
      const variable = files.filter((f) => /wght-normal/.test(f));
      if (variable.length) return variable.map((f) => ({ file: path.join(dir, f), weight: "100 900", style: "normal" }));
      const statics = files.filter((f) => /-(400|500|600|700)-normal/.test(f));
      if (statics.length) return statics.map((f) => ({ file: path.join(dir, f), weight: f.match(/-(\d{3})-/)![1], style: "normal" }));
    }
  return [];
};

const sameFamily = (a?: string, b?: string) => !!a && !!b && slug(a).replace(/-variable$/, "") === slug(b).replace(/-variable$/, "");

/* ---------------------------------------------------------------- main */

export type ExtractOpts = Partial<Common> & { routes?: string[]; force_logo?: boolean };

export const extractBrand = async (p: Project, o: ExtractOpts = {}) => {
  const ev: string[] = [];
  const code = scanCode(p.root);
  const kit: BrandKit = { mode: "light", colors: { palette: [] }, fonts: { files: [] }, evidence: ev, sources: { code: true } };
  kit.name = code.name;
  kit.tagline = code.tagline;
  kit.url = code.url;

  let live: Awaited<ReturnType<typeof scanLive>> | undefined;
  if (o.base_url) {
    live = await scanLive(p, { base_url: o.base_url, auth: o.auth, color_scheme: o.color_scheme, hide: o.hide, dismiss_overlays: o.dismiss_overlays }, o.routes?.length ? o.routes : ["/"]);
    kit.sources.live = o.base_url;
  }
  try {
    const L = live?.results ?? [];
    // --- colours
    const bgTok = token(code, ["background", "bg", "surface-0", "base-100"]);
    const inkTok = token(code, ["foreground", "fg", "text", "text-primary", "base-content"]);
    const background = L[0]?.bg ?? bgTok?.hex;
    kit.colors.background = background;
    if (L[0]?.bg) ev.push(`background ${L[0].bg} ← running app (page background)`);
    else if (bgTok) ev.push(`background ${bgTok.hex} ← ${bgTok.t.file} --${bgTok.t.name}`);
    kit.mode = background && luminance(background) < 0.25 ? "dark" : "light";
    const ink = L[0]?.text ?? inkTok?.hex;
    kit.colors.ink = ink;
    if (ink) ev.push(`ink ${ink} ← ${L[0]?.text ? "running app (body text)" : `${inkTok!.t.file} --${inkTok!.t.name}`}`);
    const colourful = (h: string) => !isNeutral(h) && chroma(h) >= 0.25 && luminance(h) > 0.02 && luminance(h) < 0.85;
    const tokAccent = token(code, ["brand", "primary", "accent", "brand-primary", "primary-500", "brand-500", "theme-primary", "tint"], colourful);
    // live accents: merge the scores of near-identical colours, keep the colourful ones
    const merged: { color: string; score: number; where: string }[] = [];
    for (const a of L.flatMap((x) => x.accents)) {
      if (!colourful(a.color)) continue;
      const m = merged.find((x) => distance(x.color, a.color) < 28);
      if (m) m.score += a.score;
      else merged.push({ ...a });
    }
    merged.sort((a, b) => b.score - a.score);
    let accent: string | undefined = merged[0]?.color;
    // the code's own brand/primary/accent token is the source of truth; the screen confirms it or stands in
    if (tokAccent) accent = tokAccent.hex;
    accent ??= tokAccent?.hex ?? code.themeColor ?? (L[0]?.themeColor ? parseColor(L[0].themeColor) : undefined);
    if (accent) {
      kit.colors.accent = accent;
      ev.push(`accent ${accent} ← ${accent === tokAccent?.hex ? `${tokAccent.t.file} --${tokAccent.t.name}${merged.some((m) => distance(m.color, tokAccent.hex) < 40) ? " (also on screen)" : ""}` : merged[0]?.color === accent ? `running app (${merged[0].where}, most used brand colour)` : "theme-color"}`);
      kit.colors.onAccent = onColor(accent);
      const second = token(code, ["secondary", "accent-2", "brand-secondary", "highlight"], (h) => colourful(h) && distance(h, accent!) > 90)?.hex ?? merged.find((m) => distance(m.color, accent!) > 90 && chroma(m.color) >= 0.35 && m.score >= 0.3 * merged[0].score)?.color;
      if (second) kit.colors.accent2 = second;
    }
    kit.colors.palette = [...new Set([accent, kit.colors.accent2, ...merged.slice(0, 6).map((m) => m.color), background, ink].filter(Boolean) as string[])].slice(0, 8);
    const muted = token(code, ["muted-foreground", "text-muted", "muted", "text-secondary"], (h) => isNeutral(h));
    if (muted) kit.colors.muted = muted.hex;
    const border = token(code, ["border", "border-color", "line", "divider"]);
    if (border) kit.colors.border = border.hex;
    const surface = token(code, ["card", "surface", "panel", "surface-1", "base-200", "muted"], (h) => isNeutral(h) && (!background || distance(h, background) < 60));
    if (surface) kit.colors.surface = surface.hex;
    if (accent && background && contrast(accent, background) < 1.6) ev.push(`note: the accent is close to the background (contrast ${contrast(accent, background).toFixed(1)}); use the ink or accent field for headlines`);

    // --- radius
    const rads = L.flatMap((x) => x.radius).filter((r) => r > 0 && r < 40);
    const radTok = code.tokens.find((t) => t.name === "radius");
    if (rads.length) {
      const counts = new Map<number, number>();
      rads.forEach((r) => counts.set(Math.round(r), (counts.get(Math.round(r)) ?? 0) + 1));
      kit.radius = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    } else if (radTok) kit.radius = Math.round(parseFloat(radTok.value) * (radTok.value.includes("rem") ? 16 : 1)) || undefined;

    // --- fonts: what the app uses, by role
    const liveFam = (role: string) => L.flatMap((x) => x.families).filter((f) => f.role === role && f.family && !/^(system-ui|-apple-system|sans-serif|serif|monospace|ui-)/i.test(f.family)).sort((a, b) => b.chars - a.chars)[0]?.family;
    const codeFam = (role?: string) => code.fonts.find((f) => (role ? f.role === role : !f.role || f.role === "text"))?.family;
    kit.fonts.text = liveFam("text") ?? codeFam("text") ?? codeFam();
    kit.fonts.display = L[0]?.heading?.family || liveFam("display") || codeFam("display") || kit.fonts.text;
    kit.fonts.mono = liveFam("mono") ?? codeFam("mono");
    for (const [role, fam] of Object.entries({ display: kit.fonts.display, text: kit.fonts.text, mono: kit.fonts.mono })) if (fam) ev.push(`${role} font "${fam}" ← ${L.length ? "running app" : code.fonts.find((f) => f.family === fam)?.from ?? "code"}`);

    // --- font files into launchcut/assets/fonts
    const fontsDir = path.join(p.assets, "fonts");
    mkdirSync(fontsDir, { recursive: true });
    const families = [...new Set([kit.fonts.display, kit.fonts.text, kit.fonts.mono].filter(Boolean) as string[])];
    for (const fam of families) {
      const s = slug(fam);
      const save = (buf: Buffer, n: number, ext: string, weight?: string, style?: string) => {
        const name = `${s}-${n}.${ext}`;
        writeFileSync(path.join(fontsDir, name), buf);
        kit.fonts.files.push({ family: fam, file: `assets/fonts/${name}`, weight, style });
      };
      let got = 0;
      // 1) the files the running app loads
      for (const f of L.flatMap((x) => x.faces).filter((x) => sameFamily(x.family, fam))) {
        const url = f.src.find((u) => /\.woff2(\?|$)/.test(u)) ?? f.src[0];
        if (!url || got >= 8) continue;
        const buf = await live!.fetchBin(url);
        if (buf) save(buf, got++, url.match(/\.(woff2?|ttf|otf)(\?|$)/)?.[1] ?? "woff2", f.weight || undefined, f.style || undefined);
      }
      // 2) font files in the repo
      if (!got) for (const f of code.faces.filter((x) => sameFamily(x.family, fam) || slug(path.basename(x.file)).startsWith(s)).slice(0, 8)) {
        save(readFileSync(f.file), got++, path.extname(f.file).slice(1), f.weight, f.style);
      }
      // 3) @fontsource in the product or in LaunchCut
      if (!got) for (const f of fontsource(fam, [p.root, path.dirname(NM)])) save(readFileSync(f.file), got++, "woff2", f.weight, f.style);
      // 4) Google Fonts
      if (!got) {
        for (const g of (await googleFont(fam)).slice(0, 4)) {
          const res = await fetch(g.url).catch(() => undefined);
          if (res?.ok) save(Buffer.from(await res.arrayBuffer()), got++, "woff2", g.weight, g.style);
        }
      }
      ev.push(got ? `font files for "${fam}": ${got} saved to launchcut/assets/fonts/` : `font "${fam}": no file found (a bundled face stands in; add the files to launchcut/assets/fonts/ and re-run)`);
    }

    // --- logo
    const existing = ["svg", "png", "webp"].map((e) => path.join(p.assets, `logo.${e}`)).find(existsSync);
    if (existing && !o.force_logo) {
      kit.logo = `assets/${path.basename(existing)}`;
      ev.push(`logo ${kit.logo} (already in launchcut/assets)`);
    } else {
      const score = (f: string) => {
        const b = path.basename(f).toLowerCase();
        return (f.endsWith(".svg") ? 3 : 1) + (/^logo\./.test(b) ? 6 : /logo/.test(b) ? 4 : /wordmark|logomark/.test(b) ? 4 : /brand/.test(b) ? 2 : /mark|icon/.test(b) ? 1 : 0) - (/favicon/.test(b) ? 2 : 0) - (/dark|white|inverse|light/.test(b) && kit.mode === "light" ? 3 : 0);
      };
      const best = [...code.logos].sort((a, b) => score(b) - score(a))[0];
      const lg = L.find((x) => x.logo)?.logo;
      if (lg?.svg && (!best || !best.endsWith(".svg"))) {
        writeFileSync(path.join(p.assets, "logo.svg"), lg.svg);
        kit.logo = "assets/logo.svg";
        ev.push("logo ← the header of the running app (inline SVG)");
      } else if (best) {
        const ext = path.extname(best);
        copyFileSync(best, path.join(p.assets, `logo${ext}`));
        kit.logo = `assets/logo${ext}`;
        ev.push(`logo ← ${path.relative(p.root, best)}`);
      } else if (lg?.src && live) {
        const buf = await live.fetchBin(lg.src);
        if (buf) {
          const ext = lg.src.match(/\.(svg|png|webp|jpe?g)(\?|$)/)?.[1] ?? "png";
          writeFileSync(path.join(p.assets, `logo.${ext}`), buf);
          kit.logo = `assets/logo.${ext}`;
          ev.push("logo ← the header of the running app (image)");
        }
      } else if (live?.logoPng) {
        writeFileSync(path.join(p.assets, "logo.png"), live.logoPng);
        kit.logo = "assets/logo.png";
        ev.push("logo ← screenshot of the header logo in the running app");
      }
      if (!kit.logo) ev.push("logo: none found. Put the logo at launchcut/assets/logo.svg (or set brand.mark for a geometric symbol).");
    }
    if (L[0]) {
      kit.name ??= L[0].title?.split(/[|–—·:-]/)[0]?.trim();
      kit.tagline ??= L[0].description;
    }
  } finally {
    await live?.close();
  }
  writeFileSync(path.join(p.dir, "brand.json"), JSON.stringify(kit, null, 2));
  const sheet = await brandSheet(p, kit).catch((e) => (ev.push(`brand sheet failed: ${(e as Error).message}`), undefined));
  return { kit, sheet };
};

/* ---------------------------------------------------------- brand sheet */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** A one-page picture of the kit (swatches, type specimens, logo), rendered with the real font files. */
export const brandSheet = async (p: Project, kit: BrandKit) => {
  const dir = path.join(p.out, "brand");
  mkdirSync(dir, { recursive: true });
  const url = (f: string) => "file://" + path.join(p.dir, f);
  const faces = kit.fonts.files.map((f) => `@font-face{font-family:"${f.family}";src:url("${url(f.file)}");font-weight:${f.weight ?? "100 900"};font-style:${f.style ?? "normal"};}`).join("\n");
  const bg = kit.colors.background ?? "#FFFFFF", ink = kit.colors.ink ?? "#111111";
  const fam = (f?: string) => (f ? `"${f}", ` : "") + "system-ui, sans-serif";
  const sw = Object.entries({ accent: kit.colors.accent, accent2: kit.colors.accent2, background: kit.colors.background, surface: kit.colors.surface, ink: kit.colors.ink, muted: kit.colors.muted, border: kit.colors.border }).filter(([, v]) => v);
  const html = `<!doctype html><html><head><style>${faces}
  *{box-sizing:border-box;margin:0} body{width:1400px;padding:48px;background:${bg};color:${ink};font-family:${fam(kit.fonts.text)}}
  .row{display:flex;gap:18px;align-items:flex-end;flex-wrap:wrap} .sw{width:150px} .chip{height:92px;border-radius:${kit.radius ?? 12}px;border:1px solid rgba(127,127,127,.25)}
  .lab{font:500 15px/1.3 ${fam(kit.fonts.text)};margin-top:8px;opacity:.75} h1{font-family:${fam(kit.fonts.display)};font-size:84px;letter-spacing:-.035em;line-height:1;font-weight:650}
  .btn{display:inline-block;padding:16px 26px;border-radius:${kit.radius ?? 12}px;background:${kit.colors.accent ?? ink};color:${kit.colors.onAccent ?? bg};font:600 20px ${fam(kit.fonts.text)}}
  .mono{font-family:${fam(kit.fonts.mono)};font-size:18px;opacity:.8} .logo{height:64px;max-width:360px;object-fit:contain}
  </style></head><body>
  <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:36px">${kit.logo ? `<img class="logo" src="${url(kit.logo)}">` : `<div style="font:700 28px ${fam(kit.fonts.display)}">${esc(kit.name ?? "Brand")}</div>`}<div class="lab">${esc(kit.mode)} UI · radius ${kit.radius ?? "?"}px</div></div>
  <h1>${esc(kit.name ?? "Your product")}: ${esc((kit.tagline ?? "the headline face").slice(0, 48))}</h1>
  <p style="font-size:26px;line-height:1.4;margin:22px 0 30px;max-width:1000px;opacity:.85">Body text in ${esc(kit.fonts.text ?? "the default face")}. The quick brown fox jumps over the lazy dog, 0123456789.</p>
  <div class="row" style="margin-bottom:34px"><span class="btn">${esc("Get started")}</span><span class="mono">${esc(kit.fonts.mono ?? "mono")}: const x = 42;</span></div>
  <div class="row">${sw.map(([k, v]) => `<div class="sw"><div class="chip" style="background:${v}"></div><div class="lab">${k}<br>${v}</div></div>`).join("")}</div>
  <div class="lab" style="margin-top:26px">display: ${esc(kit.fonts.display ?? "—")} · text: ${esc(kit.fonts.text ?? "—")} · mono: ${esc(kit.fonts.mono ?? "—")} · ${kit.fonts.files.length} font files</div>
  </body></html>`;
  const htmlFile = path.join(dir, "brand.html");
  writeFileSync(htmlFile, html);
  const chromium = loadChromium();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
    await page.goto("file://" + htmlFile);
    await page.evaluate("document.fonts.ready");
    const out = path.join(dir, "brand-sheet.jpg");
    await page.screenshot({ path: out, fullPage: true, type: "jpeg", quality: 85 });
    return out;
  } finally {
    await browser.close();
  }
};

/** Short summary for the agent. */
export const describeBrand = (k: BrandKit) =>
  [
    `name: ${k.name ?? "?"} · url: ${k.url ?? "?"} · ${k.mode} UI`,
    `accent ${k.colors.accent ?? "?"}${k.colors.accent2 ? ` · second ${k.colors.accent2}` : ""} · background ${k.colors.background ?? "?"} · ink ${k.colors.ink ?? "?"}${k.colors.muted ? ` · muted ${k.colors.muted}` : ""}${k.colors.border ? ` · border ${k.colors.border}` : ""}`,
    `fonts: display "${k.fonts.display ?? "?"}", text "${k.fonts.text ?? "?"}"${k.fonts.mono ? `, mono "${k.fonts.mono}"` : ""} (${k.fonts.files.length} files) · radius ${k.radius ?? "?"}px · logo ${k.logo ?? "none"}`,
    `palette: ${k.colors.palette.join(" ")}`,
    "Evidence:",
    ...k.evidence.map((e) => `- ${e}`),
  ].join("\n");

export { chroma };
