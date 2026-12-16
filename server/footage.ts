/**
 * Footage: everything that turns a customer's real product into film material.
 *
 *  Option 1 — capturePages(url): opens the public site, picks the key pages (home, features, pricing…),
 *             takes 2x full-page screenshots at desktop and phone width, and records the boxes of every
 *             heading, button, input, image and card so the camera knows exactly where to look.
 *  Option 2 — addImage / addVideo / addYoutube: the customer's own screenshots or screen recordings.
 *             Recordings are transcoded and scanned for the moments where something happens, with
 *             zoom targets where the screen changes (clicks, typing, new panels).
 *             rebuildImage() asks Claude to read a screenshot into a structured UI that the film
 *             re-animates (types, clicks, updates) like the built-in product shots.
 *
 * Files live in public/uploads/footage/<id>/ and are referenced as "uploads/footage/<id>/<file>".
 */
import path from "node:path";
import { loadChromium } from "./browser";
import { markRegions, stitch, timelineSheets } from "../agent/sheet";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { copyFileSync, mkdirSync, readFileSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { cleanVideo } from "./clean";
import sharp from "sharp";

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number(n) || 0));
import { REBUILD_BLOCKS, RebuildSchema, type Capture, type Footage, type Moment, type Rebuild, type Region } from "../src/remotion/types";

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, "..");
export const FOOTAGE_DIR = path.join(ROOT, "public/uploads/footage");

const newDir = () => {
  const id = randomUUID().slice(0, 8);
  const dir = path.join(FOOTAGE_DIR, id);
  mkdirSync(dir, { recursive: true });
  return { id, dir, rel: (f: string) => `uploads/footage/${id}/${f}` };
};

/* ================================================================ option 1: public pages */

const SKIP = /(about|company|team|login|signin|sign-in|signup|sign-up|auth|register|privacy|terms|refund|cookie|legal|blog|careers|jobs|contact|support|affiliate|press|status|docs?\b|help|faq|sitemap|\.(pdf|png|jpe?g|zip)$)/i;
const PREFER = ["features", "product", "how-it-works", "how", "pricing", "generate", "demo", "tools", "solutions", "platform", "use-cases", "integrations", "app"];
const MAX_H = 4200; // CSS px captured per page (about 4-5 screens)

type RawRegion = Omit<Region, "id">;

/** Runs in the page: boxes of everything a camera might want to visit (CSS px, page coordinates). */
const collectRegions = (): RawRegion[] => {
  const out: RawRegion[] = [];
  const vw = document.documentElement.clientWidth;
  const clean = (s: string) => s.replace(/\s+/g, " ").trim();
  const label = (el: Element) =>
    clean((el as HTMLElement).innerText || el.getAttribute("aria-label") || el.getAttribute("alt") || el.getAttribute("placeholder") || el.getAttribute("title") || "");
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
  };
  const visible = (el: Element) => {
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.1) return false;
    const b = box(el);
    return b.w > 8 && b.h > 8 && b.x < vw && b.x + b.w > 0;
  };
  const push = (el: Element, kind: RawRegion["kind"], text: string) => {
    if (visible(el)) out.push({ kind, label: text.slice(0, 72), ...box(el) });
  };
  document.querySelectorAll("h1, h2, h3").forEach((el) => {
    const t = label(el);
    if (t.length > 2 && t.length < 140) push(el, "heading", t);
  });
  document.querySelectorAll("a, button, [role=button]").forEach((el) => {
    const cs = getComputedStyle(el);
    const t = label(el);
    const filled = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent";
    const bordered = parseFloat(cs.borderTopWidth) > 0;
    if (t.length > 1 && t.length < 34 && (filled || bordered) && el.getBoundingClientRect().height >= 28) push(el, "button", t);
  });
  document.querySelectorAll("input:not([type=hidden]), textarea, select").forEach((el) => push(el, "input", label(el) || (el as HTMLInputElement).name || "Input"));
  document.querySelectorAll("img, video, canvas, picture, svg").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width >= 220 && r.height >= 140) push(el, "image", label(el) || "Image");
  });
  document.querySelectorAll("div, article, li, a, [data-testid]").forEach((el) => {
    const r = el.getBoundingClientRect();
    // App rows and panels can be wide; whole-page wrappers are not regions.
    if (r.width < 180 || r.height < 64 || r.width > vw * 0.86 || r.height > 900) return;
    const cs = getComputedStyle(el);
    const rad = parseFloat(cs.borderTopLeftRadius);
    const framed = cs.boxShadow !== "none" || parseFloat(cs.borderTopWidth) > 0 || (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent");
    if (rad >= 6 && framed) {
      const first = clean(((el as HTMLElement).innerText || "").split("\n").find((l) => l.trim().length > 3) ?? "");
      if (first.length > 3) push(el, "card", first);
    }
  });
  const nav = document.querySelector("header, nav");
  if (nav) push(nav, "nav", "Navigation");
  return out;
};

const iou = (a: RawRegion, b: RawRegion) => {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const i = x * y;
  return i / (a.w * a.h + b.w * b.h - i);
};
const inside = (a: RawRegion, b: RawRegion) => a.x >= b.x - 2 && a.y >= b.y - 2 && a.x + a.w <= b.x + b.w + 2 && a.y + a.h <= b.y + b.h + 2;

/** Keep a useful, non-overlapping set: ≤ 32 regions, best kinds first, sorted top to bottom. */
export const pickRegions = (raw: RawRegion[], pageW: number, pageH: number): Region[] => {
  const CAP: Record<RawRegion["kind"], number> = { heading: 10, button: 8, input: 6, image: 6, card: 10, nav: 1, text: 4 };
  const ORDER: RawRegion["kind"][] = ["heading", "button", "input", "image", "card", "nav"];
  const cand = raw
    .filter((r) => r.y + r.h <= pageH && r.y >= 0 && r.w > 10 && r.h > 10)
    .filter((r) => r.kind === "image" || r.kind === "nav" || r.w < pageW * 0.92)
    .map((r) => ({ ...r, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }));
  // Grid containers are not cards: drop a card that wraps two or more other cards.
  const cards = cand.filter((r) => r.kind === "card");
  const leafCards = cards.filter((c) => cards.filter((o) => o !== c && inside(o, c)).length < 2);
  const kept: RawRegion[] = [];
  for (const kind of ORDER) {
    const pool = (kind === "card" ? leafCards : cand.filter((r) => r.kind === kind)).sort((a, b) => (kind === "card" ? a.w * a.h - b.w * b.h : a.y - b.y));
    let n = 0;
    for (const r of pool) {
      if (n >= CAP[kind]) break;
      if (kept.some((k) => iou(k, r) > 0.55 || (k.kind === r.kind && (inside(r, k) || inside(k, r))))) continue;
      if (kept.some((k) => k.label === r.label && k.kind === r.kind)) continue;
      kept.push(r);
      n++;
    }
  }
  return kept
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .slice(0, 32)
    .map((r, i) => ({ id: `r${i + 1}`, ...r }));
};

/**
 * Close cookie banners and popups so they don't sit on every shot, then hide what is still pinned to the
 * lower part of the screen (chat bubbles, region notices). The header stays.
 */
export const dismissOverlays = async (page: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const re of [/^accept( all)?( cookies)?$/i, /^(i )?agree$/i, /^got it$/i, /^allow all$/i, /^ok(ay)?$/i, /^(close|dismiss|×|✕|x)$/i]) {
    const b = page.getByRole("button", { name: re }).first();
    if (await b.isVisible().catch(() => false)) await b.click({ timeout: 1500 }).catch(() => undefined);
  }
  await page.evaluate(() => {
    const vh = window.innerHeight;
    document.querySelectorAll("body *").forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "sticky") return;
      const r = el.getBoundingClientRect();
      if (r.top > vh * 0.3 || (r.height > vh * 0.5 && r.width > 200 && cs.position === "fixed" && r.top > 0)) (el as HTMLElement).style.setProperty("visibility", "hidden", "important");
    });
  }).catch(() => undefined);
};

/** Error and empty pages are not footage. */
const isBroken = async (page: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const t: string = await page.evaluate(() => `${document.title} ${document.querySelector("h1")?.textContent ?? ""} ${document.body.innerText.length}`).catch(() => "");
  return /(not found|404|page doesn.t exist|something went wrong|error)/i.test(t) || /\s(\d{1,3})$/.test(t);
};

/** Scroll through so lazy images and on-scroll animations have run, then return to the top. */
const settle = async (page: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  await page.evaluate(async (maxH: number) => {
    const h = Math.min(document.documentElement.scrollHeight, maxH);
    for (let y = 0; y < h; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  }, MAX_H);
  await page.waitForTimeout(900);
};

/**
 * Capture a page the way a visitor sees it: one screen at a time, giving each screen's on-scroll
 * animations and late-loading data time to finish, then join the screens. (A single full-page
 * screenshot catches animated sections in their empty starting state.)
 */
export const shoot = async (page: any, file: string): Promise<Omit<Capture, "src">> => { // eslint-disable-line @typescript-eslint/no-explicit-any
  await settle(page);
  const { w, h, vh, dpr } = await page.evaluate(() => ({ w: document.documentElement.clientWidth, h: document.documentElement.scrollHeight, vh: window.innerHeight, dpr: window.devicePixelRatio }));
  const height = Math.min(h, MAX_H);
  await page.addStyleTag({ content: "html,body{scroll-behavior:auto!important}" });
  const parts: { file: string; y: number }[] = [];
  for (let y = 0, i = 0; y < height; y += vh - 80, i++) {
    await page.evaluate((t: number) => window.scrollTo({ top: t, behavior: "instant" }), y);
    if (i === 1) {
      // Pinned headers and bars would repeat in every screen: show them only in the first.
      await page.evaluate(() => document.querySelectorAll("body *").forEach((el) => {
        const p = getComputedStyle(el).position;
        if (p === "fixed" || p === "sticky") (el as HTMLElement).style.setProperty("visibility", "hidden", "important");
      }));
    }
    await page.waitForTimeout(i === 0 ? 1800 : 1300);
    const at: number = await page.evaluate(() => window.scrollY);
    const part = file.replace(/\.jpg$/, `.part${i}.jpg`);
    await page.screenshot({ path: part, type: "jpeg", quality: 90 });
    parts.push({ file: part, y: Math.round(at * dpr) });
    if (at + vh >= h) break;
  }
  await compose("stitch", { w: Math.round(w * dpr), h: Math.round(height * dpr), parts, out: file });
  for (const p of parts) rmSync(p.file, { force: true });
  // Boxes are measured last, once every section has animated in and loaded its data.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);
  const raw: RawRegion[] = await page.evaluate(collectRegions);
  // Broken copy on the site itself (a literal "\n", markdown "##") must never be zoomed into.
  const bad: { y: number; h: number }[] = await page.evaluate(() => {
    const out: { y: number; h: number }[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const t = n.textContent ?? "";
      if (!/\\n|(^|\s)##\s|\{\{|undefined|NaN/.test(t)) continue;
      const el = n.parentElement;
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.height > 0) out.push({ y: Math.round(r.top + window.scrollY), h: Math.round(r.height) });
    }
    return out;
  });
  const near = (r: { y: number; h: number }) => bad.some((b) => r.y < b.y + b.h + 160 && r.y + r.h > b.y - 160);
  return { width: w, height, regions: pickRegions(raw, w, height).filter((r) => !near(r)), bad: bad.length ? bad : undefined };
};

/** Image helpers (sharp). Returns JSON, as the old Python helper did. */
export const compose = async (cmd: "stitch" | "mark" | "timeline", spec: object): Promise<string> => {
  const s = spec as never;
  if (cmd === "stitch") return JSON.stringify(await stitch(s));
  if (cmd === "mark") return JSON.stringify(await markRegions(s));
  const t = spec as { frames: { file: string; t: number }[]; out: string };
  return JSON.stringify(await timelineSheets(t.frames, t.out));
};

/** Numbered region boxes drawn on the page, in chunks a vision model can read. Returns public paths. */
export const markCapture = async (cap: Capture, dirRel: string, name: string): Promise<string[]> => {
  const out = path.join(ROOT, "public", dirRel, `${name}-marked.jpg`);
  const width = cap.width > 800 ? 1000 : 600;
  const files: string[] = JSON.parse(await compose("mark", { src: path.join(ROOT, "public", cap.src), cssW: cap.width, width, regions: cap.regions, chunk: Math.round(width * 1.25), out }));
  return files.map((f) => path.relative(path.join(ROOT, "public"), f));
};

/** Same-origin links from the home page, best "show the product" pages first. */
const choosePages = (home: URL, hrefs: { href: string; nav: boolean }[], max: number) => {
  const seen = new Set<string>([home.pathname.replace(/\/$/, "") || "/"]);
  const links: { url: string; rank: number }[] = [];
  for (const { href: h, nav } of hrefs) {
    let u: URL;
    try {
      u = new URL(h, home);
    } catch {
      continue;
    }
    if (u.origin !== home.origin || SKIP.test(u.pathname)) continue;
    const key = u.pathname.replace(/\/$/, "") || "/";
    if (seen.has(key) || key.split("/").length > 3) continue;
    seen.add(key);
    const i = PREFER.findIndex((p) => key.toLowerCase().includes(p));
    links.push({ url: u.origin + key, rank: (i < 0 ? 40 : i) + (nav ? 0 : 3) });
  }
  return links.sort((a, b) => a.rank - b.rank).slice(0, max).map((l) => l.url);
};

/**
 * Option 1. Capture the home page plus up to `extra` key pages, at desktop (1440) and phone (430) width.
 * Returns one Footage item per page.
 */
export const capturePages = async (url: string, opts: { extra?: number; pages?: string[] } = {}): Promise<Footage[]> => {
  const chromium = loadChromium();
  const home = new URL(/^https?:\/\//.test(url) ? url : `https://${url}`);
  const browser = await chromium.launch();
  const out: Footage[] = [];
  try {
    const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const phone = await browser.newContext({
      viewport: { width: 430, height: 932 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    });
    // tsx/esbuild wraps functions in __name(); define it inside the page so page.evaluate() works.
    for (const c of [desk, phone]) await c.addInitScript({ content: "window.__name = (f) => f;" });
    const dp = await desk.newPage();
    const pp = await phone.newPage();
    const open = async (page: any, u: string) => { // eslint-disable-line @typescript-eslint/no-explicit-any
      await page.goto(u, { waitUntil: "networkidle", timeout: 30000 }).catch(() => page.waitForLoadState("domcontentloaded").catch(() => undefined));
      await page.waitForTimeout(800);
      await dismissOverlays(page);
    };
    await open(dp, home.href);
    const hrefs: { href: string; nav: boolean }[] = await dp.evaluate(() =>
      [...document.querySelectorAll("a[href]")].map((a) => ({ href: a.getAttribute("href") ?? "", nav: !!a.closest("header, nav") })),
    );
    const want = 1 + (opts.pages?.length ?? opts.extra ?? 2);
    const list = [home.href, ...(opts.pages?.length ? opts.pages : choosePages(home, hrefs, 8))];
    for (const u of list) {
      if (out.length >= want) break;
      if (u !== home.href) await open(dp, u);
      if (out.length > 0 && (SKIP.test(new URL(dp.url()).pathname) || (await isBroken(dp)))) continue;
      const i = out.length;
      const { id, dir, rel } = newDir();
      const title = await dp.title();
      const d = await shoot(dp, path.join(dir, "desktop.jpg"));
      await open(pp, u);
      const m = await shoot(pp, path.join(dir, "mobile.jpg"));
      const desktop: Capture = { src: rel("desktop.jpg"), ...d };
      const mobile: Capture = { src: rel("mobile.jpg"), ...m };
      desktop.marked = await markCapture(desktop, `uploads/footage/${id}`, "desktop");
      out.push({ id: `p${i + 1}`, kind: "page", title, url: u, desktop, mobile });
    }
  } finally {
    await browser.close();
  }
  return out;
};

/* ================================================================ option 2: uploads */

const probe = async (file: string) => {
  const { stdout } = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", file]);
  const j = JSON.parse(stdout) as { streams: { width: number; height: number }[]; format?: { duration?: string } };
  return { width: j.streams[0].width, height: j.streams[0].height, duration: Number(j.format?.duration ?? 0) };
};

/** A screenshot the customer uploaded. Stored as-is; regions can be added by rebuildImage(). */
export const addImage = async (file: string, n: number, title?: string): Promise<Footage> => {
  const { dir, rel } = newDir();
  const ext = path.extname(file).toLowerCase() || ".png";
  copyFileSync(file, path.join(dir, `shot${ext}`));
  const { width, height } = await probe(file);
  return { id: `i${n}`, kind: "image", title, desktop: { src: rel(`shot${ext}`), width, height, regions: [] } };
};

/**
 * Find the moments in a screen recording where something happens.
 * Frames are sampled at 5 fps in greyscale; the difference between frames gives activity and
 * where it is (the centroid of the changed pixels). A click, typing or a panel opening is a
 * small, local change: that is where the camera zooms. A full-screen change is a page switch.
 */
type Act = { a: number; x: number; y: number; area: number };

/** Per-sample screen change: how much, where, and how spread out. */
const activity = (frames: Buffer, W: number, H: number): Act[] => {
  const size = W * H;
  const n = Math.floor(frames.length / size);
  const act: Act[] = [{ a: 0, x: 0.5, y: 0.5, area: 0 }];
  for (let i = 1; i < n; i++) {
    let c = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let p = 0; p < size; p++) {
      if (Math.abs(frames[i * size + p] - frames[(i - 1) * size + p]) > 14) {
        const x = p % W, y = (p / W) | 0;
        c++; sx += x; sy += y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    act.push({ a: c / size, x: c ? sx / c / W : 0.5, y: c ? sy / c / H : 0.5, area: c ? ((x1 - x0 + 1) * (y1 - y0 + 1)) / size : 0 });
  }
  return act;
};

/** Interest per sample: local changes count most, page switches a little, stillness nothing. */
const localScore = (act: Act[]) => act.map((s) => (s.a > 0.0015 && s.area < 0.35 ? Math.min(1, s.a * 40) : s.a >= 0.35 ? 0.3 : 0));

/** Zoom keys for samples [from, to): runs of local change → zoom to their average position, sized by how big the change is. */
const zoomRuns = (act: Act[], local: number[], fps: number, from: number, to: number): Moment["zooms"] => {
  const zooms: Moment["zooms"] = [];
  let runStart = -1;
  for (let i = from; i <= to && i < act.length; i++) {
    const on = local[i] > 0 && act[i].area < 0.35;
    if (on && runStart < 0) runStart = i;
    if ((!on || i === to) && runStart >= 0) {
      const seg = act.slice(runStart, i + 1).filter((s) => s.a > 0.0015 && s.area < 0.35);
      if (seg.length) {
        const x = seg.reduce((s, v) => s + v.x, 0) / seg.length;
        const y = seg.reduce((s, v) => s + v.y, 0) / seg.length;
        const area = seg.reduce((s, v) => s + v.area, 0) / seg.length;
        const t = runStart / fps;
        if (!zooms.length || t - zooms[zooms.length - 1].t > 0.9) zooms.push({ t: +t.toFixed(2), x: +x.toFixed(3), y: +y.toFixed(3), z: +Math.max(1.25, Math.min(2.1, 0.42 / Math.sqrt(Math.max(area, 0.01)))).toFixed(2) });
      }
      runStart = -1;
    }
  }
  return zooms;
};

export const findMoments = (frames: Buffer, W: number, H: number, fps: number, duration: number, max = 6): Moment[] => {
  const act = activity(frames, W, H);
  const n = act.length;
  const local = localScore(act);
  const win = Math.max(10, Math.round(fps * 4)); // 4 s windows
  const score = (i: number) => local.slice(i, i + win).reduce((s, v) => s + v, 0);
  const picks: { i: number; s: number }[] = [];
  const taken = new Array(n).fill(false);
  const cands = Array.from({ length: Math.max(1, n - win) }, (_, i) => ({ i, s: score(i) })).sort((a, b) => b.s - a.s);
  for (const c of cands) {
    if (picks.length >= max || c.s <= 0.2) break;
    if (taken.slice(Math.max(0, c.i - 2), c.i + win + 2).some(Boolean)) continue;
    picks.push(c);
    for (let k = c.i; k < c.i + win && k < n; k++) taken[k] = true;
  }
  if (!picks.length) picks.push({ i: 0, s: 0 });
  return picks
    .sort((a, b) => a.i - b.i)
    .map((p, k) => ({
      id: `m${k + 1}`,
      start: +(p.i / fps).toFixed(2),
      end: +Math.min(duration, (p.i + win) / fps).toFixed(2),
      score: +p.s.toFixed(2),
      zooms: zoomRuns(act, local, fps, p.i, p.i + win).slice(0, 4),
    }));
};

/** Zoom points across a whole recording, so any window the planner picks can be framed. */
export const zoomTrack = (frames: Buffer, W: number, H: number, fps: number) => {
  const act = activity(frames, W, H);
  return zoomRuns(act, localScore(act), fps, 0, act.length - 1);
};

/** Contact sheets of a recording: a frame every `step` seconds, time-stamped. */
export const makeTimeline = async (clip: string, dir: string, duration: number) => {
  const step = duration <= 60 ? 1 : duration <= 240 ? 2 : 3;
  const fdir = path.join(dir, "tl");
  mkdirSync(fdir, { recursive: true });
  // Pick exact frames (the clip is 30 fps): the fps filter's sampling put labels 2-3 s ahead of the real frame.
  await run("ffmpeg", ["-v", "error", "-y", "-i", clip, "-vf", `select='not(mod(n\\,${step * 30}))',scale=320:-2`, "-fps_mode", "vfr", "-q:v", "4", path.join(fdir, "%04d.jpg")]);
  const frames = Array.from({ length: Math.floor(duration / step) }, (_, i) => ({ file: path.join(fdir, `${String(i + 1).padStart(4, "0")}.jpg`), t: i * step })).filter((f) => existsSync(f.file));
  const sheets: string[] = JSON.parse(await compose("timeline", { frames, out: path.join(dir, "timeline.jpg") }));
  rmSync(fdir, { recursive: true, force: true });
  return { step, sheets: sheets.map((f) => path.relative(path.join(ROOT, "public"), f)) };
};

/** A screen recording or demo video: transcode for the renderer, then find its best moments. */
export const addVideo = async (file: string, n: number, title?: string): Promise<Footage> => {
  const { dir, rel } = newDir();
  const out = path.join(dir, "clip.mp4");
  await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", "scale='min(1920,iw)':-2,fps=30", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { maxBuffer: 1 << 26 });
  const info = await probe(out);
  const W = 96, H = 54, fps = 5;
  const { stdout } = await run("ffmpeg", ["-v", "error", "-i", out, "-vf", `fps=${fps},scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"], { encoding: "buffer", maxBuffer: 1 << 28 });
  const buf = stdout as unknown as Buffer;
  const moments = findMoments(buf, W, H, fps, info.duration);
  for (const m of moments) {
    const f = `${m.id}.jpg`;
    await run("ffmpeg", ["-v", "error", "-y", "-ss", String((m.start + m.end) / 2), "-i", out, "-frames:v", "1", "-vf", "scale=480:-2", path.join(dir, f)]);
    m.thumb = rel(f);
  }
  const track = zoomTrack(buf, W, H, fps);
  const timeline = await makeTimeline(out, dir, info.duration);
  // Crop bars and caption strips, flag title cards, mascots and other-language text.
  return cleanVideo({ id: `v${n}`, kind: "video", title, video: { src: rel("clip.mp4"), ...info }, moments, track, timeline });
};
/**
 * A demo already on YouTube. Only for videos the customer owns (the caller must confirm this).
 * Needs yt-dlp on the server (pip install yt-dlp).
 */
export const addYoutube = async (url: string, n: number): Promise<Footage> => {
  if (!/^https:\/\/(www\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[\w-]{6,}/.test(url)) throw new Error("That doesn't look like a YouTube video link.");
  const { dir } = newDir();
  const file = path.join(dir, "source.mp4");
  const args = ["-f", "bv*[height<=1080][ext=mp4]/b[ext=mp4]/b", "--no-playlist", "--max-filesize", "400M", "-o", file, url];
  try {
    await run("yt-dlp", args, { maxBuffer: 1 << 26 });
  } catch {
    await run("python3", ["-m", "yt_dlp", ...args], { maxBuffer: 1 << 26 });
  }
  if (!existsSync(file)) throw new Error("Couldn't download that video.");
  return addVideo(file, n, "YouTube demo");
};

/* ================================================================ AI rebuild */

const rebuildJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["app", "nav", "title", "blocks"],
  properties: {
    app: { type: "string", description: "Window title, e.g. 'Acme · Dashboard'" },
    nav: { type: "array", items: { type: "string" }, description: "Sidebar or top navigation labels, 0-6" },
    title: { type: "string", description: "Main heading of the screen" },
    blocks: {
      type: "array",
      description: "3-6 blocks top to bottom, the parts worth animating",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "label", "value", "items", "box"],
        properties: {
          box: {
            type: "object",
            additionalProperties: false,
            required: ["x", "y", "w", "h"],
            description: "Tight bounding box of this block in the screenshot, in 0-1000 units of its width (x, w) and height (y, h)",
            properties: { x: { type: "integer" }, y: { type: "integer" }, w: { type: "integer" }, h: { type: "integer" } },
          },
          kind: { type: "string", enum: [...REBUILD_BLOCKS] },
          label: { type: "string" },
          value: { type: "string", description: "input: text typed in; button: result shown after the click; stat: the number" },
          items: { type: "array", items: { type: "string" }, description: "list rows, card titles or chips" },
        },
      },
    },
  },
};

/** Read a screenshot into a structured, animatable UI. Needs ANTHROPIC_API_KEY. */
export const rebuildImage = async (src: string, model = process.env.LAUNCHCUT_MODEL ?? "claude-opus-5-5"): Promise<Rebuild> => {
  const useGemini = model.startsWith("gemini") || (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN && !!process.env.GEMINI_API_KEY);
  if (!useGemini && !process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) throw new Error("AI rebuild needs ANTHROPIC_API_KEY (or GEMINI_API_KEY) on the server.");
  const file = path.join(ROOT, "public", src);
  const ext = path.extname(file).toLowerCase();
  const media = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  const prompt = `This is a screenshot of a customer's product. Read it into a simple UI description that will be re-animated in a launch film: inputs get typed into, the main button gets clicked and its result appears, lists and cards fill in. Use only text you can see, keep labels short, and give the main action button a realistic result in "value". For every block give its tight bounding box (an input: just the field; a button: just the button; a result: the whole result area). Use empty strings / empty arrays for fields that don't apply.`;
  let text: { type: "text"; text: string } | undefined;
  if (useGemini) {
    const gm = model.startsWith("gemini") ? model : "gemini-4-neon";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${gm}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ inline_data: { mime_type: media, data: readFileSync(file).toString("base64") } }, { text: prompt }] }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: rebuildJsonSchema } }),
    });
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[]; error?: { message: string } };
    if (!res.ok || j.error) throw new Error(`Gemini: ${j.error?.message ?? res.status}`);
    const t = j.candidates?.[0]?.content?.parts?.filter((p) => !p.thought && p.text).map((p) => p.text).join("");
    if (t) text = { type: "text", text: t };
  } else {
    const client = new Anthropic();
    const res = await client.messages.create({
      model,
      max_tokens: 4000,
      output_config: { format: { type: "json_schema", schema: rebuildJsonSchema } },
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: media, data: readFileSync(file).toString("base64") } }, { type: "text", text: prompt }] }],
    } as unknown as Anthropic.Messages.MessageCreateParamsNonStreaming);
    const t = res.content.find((x) => x.type === "text");
    if (t && t.type === "text") text = { type: "text", text: t.text };
  }
  if (!text) throw new Error("No rebuild returned");
  const raw = JSON.parse(text.text) as Rebuild;
  // Sample each block's background and text colour so the animation can cover and re-draw it in place.
  const img = sharp(file);
  const meta = await img.metadata();
  const IW = meta.width ?? 1, IH = meta.height ?? 1;
  const hex = (c: { r: number; g: number; b: number }) => "#" + [c.r, c.g, c.b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
  const blocks = await Promise.all(
    raw.blocks.map(async (b) => {
      const bx = b.box ? { x: clamp01(b.box.x / 1000), y: clamp01(b.box.y / 1000), w: clamp01(b.box.w / 1000), h: clamp01(b.box.h / 1000) } : undefined;
      let fill: string | undefined, ink: string | undefined;
      if (bx && bx.w > 0.01 && bx.h > 0.005) {
        const region = { left: Math.floor(bx.x * IW), top: Math.floor(bx.y * IH), width: Math.max(2, Math.min(IW - Math.floor(bx.x * IW), Math.round(bx.w * IW))), height: Math.max(2, Math.min(IH - Math.floor(bx.y * IH), Math.round(bx.h * IH))) };
        try {
          const { data, info } = await sharp(file).extract(region).removeAlpha().raw().toBuffer({ resolveWithObject: true });
          // Background = most common colour (quantised); ink = the pixel farthest from it in luminance.
          const counts = new Map<number, number>();
          let lum0 = 0, far = { d: -1, r: 0, g: 0, b: 0 };
          for (let i = 0; i < data.length; i += 3 * 3) {
            const k = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
            counts.set(k, (counts.get(k) ?? 0) + 1);
          }
          const top = [...counts.entries()].sort((a, c) => c[1] - a[1])[0][0];
          const bg = { r: ((top >> 10) & 31) * 8 + 4, g: ((top >> 5) & 31) * 8 + 4, b: (top & 31) * 8 + 4 };
          lum0 = 0.299 * bg.r + 0.587 * bg.g + 0.114 * bg.b;
          for (let i = 0; i < data.length; i += 3 * 2) {
            const d = Math.abs(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2] - lum0);
            if (d > far.d) far = { d, r: data[i], g: data[i + 1], b: data[i + 2] };
          }
          fill = hex(bg);
          ink = far.d > 60 ? hex(far) : lum0 > 128 ? "#111111" : "#f4f4f5";
          void info;
        } catch {
          /* keep unsampled */
        }
      }
      return { ...b, box: bx, fill, ink, value: b.value || undefined, items: b.items?.length ? b.items : undefined };
    }),
  );
  return RebuildSchema.parse({ ...raw, blocks });
};
