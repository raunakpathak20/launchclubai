/**
 * Footage of the product itself, taken from its running app (the agent starts the dev server):
 * - screens: full captures of routes (desktop + phone) with every element's box, for "page" scenes
 *   where the camera glides between regions;
 * - flows: real interactions (click, type, scroll) recorded as video with a visible cursor, for "clip"
 *   scenes, with zoom targets taken from where each action happened.
 */
import path from "node:path";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { loadChromium } from "../server/browser";
import { compose, shoot, dismissOverlays } from "../server/footage";
import type { Capture, Footage } from "../src/remotion/types";
import { saveFootage } from "./film";
import { contactSheet } from "./sheet";
import type { Project } from "./project";

const run = promisify(execFile);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = any;

export type Step =
  | { action: "click"; selector: string; pause?: number }
  | { action: "type"; selector: string; text: string; pause?: number; delay?: number }
  | { action: "press"; key: string; pause?: number }
  | { action: "hover"; selector: string; pause?: number }
  | { action: "select"; selector: string; value: string; pause?: number }
  | { action: "scroll"; y: number; selector?: string; pause?: number }
  | { action: "wait"; ms?: number; selector?: string }
  | { action: "goto"; path: string; pause?: number };

export type Auth = {
  /** A Playwright storageState JSON file (cookies + localStorage), relative to the project. */
  storage_state?: string;
  cookies?: { name: string; value: string; domain?: string; path?: string }[];
  local_storage?: Record<string, string>;
  headers?: Record<string, string>;
};

export type Common = { base_url: string; auth?: Auth; color_scheme?: "light" | "dark"; hide?: string[]; dismiss_overlays?: boolean };

/** Dev-tool chrome that must never appear in a launch film. */
const DEV_CHROME = [
  "nextjs-portal", "[data-nextjs-toast]", "[data-nextjs-dev-tools-button]", "#__next-build-watcher", "vite-error-overlay", "#vite-error-overlay",
  ".tsqd-parent-container", ".ReactQueryDevtools", "#react-refresh-overlay", "astro-dev-toolbar", "[data-sonner-toaster]:empty", "#webpack-dev-server-client-overlay",
];

export const contextFor = async (browser: Page, p: Project, c: Common, mobile: boolean) => {
  const opts: Record<string, unknown> = mobile
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }
    : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
  if (c.color_scheme) opts.colorScheme = c.color_scheme;
  if (c.auth?.storage_state) opts.storageState = path.resolve(p.root, c.auth.storage_state);
  if (c.auth?.headers) opts.extraHTTPHeaders = c.auth.headers;
  const ctx = await browser.newContext(opts);
  const base = new URL(c.base_url);
  if (c.auth?.cookies?.length) await ctx.addCookies(c.auth.cookies.map((k) => ({ path: "/", domain: base.hostname, ...k })));
  const hide = [...DEV_CHROME, ...(c.hide ?? [])].join(",");
  const ls = c.auth?.local_storage ?? {};
  await ctx.addInitScript({
    content: `window.__name = (f) => f;
      try { const ls = ${JSON.stringify(ls)}; for (const k in ls) localStorage.setItem(k, ls[k]); } catch {}
      addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(`${hide}{display:none!important;visibility:hidden!important}`)}; document.head.appendChild(s); });`,
  });
  return ctx;
};

export const open = async (page: Page, url: string, c: Common) => {
  // Dev servers keep a socket open, so "networkidle" may never come: load, then let data arrive.
  await page.goto(url, { waitUntil: "load", timeout: 45000 }).catch(() => undefined);
  await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => undefined);
  await page.waitForTimeout(700);
  if (c.dismiss_overlays) await dismissOverlays(page);
};

const center = async (page: Page, selector: string) => {
  const el = page.locator(selector).first();
  await el.waitFor({ state: "visible", timeout: 15000 });
  await el.scrollIntoViewIfNeeded().catch(() => undefined);
  const b = await el.boundingBox();
  if (!b) throw new Error(`"${selector}" has no box on screen`);
  return { el, x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

/** The mouse as a person moves it: an eased arc to the target, every position logged for the film's cursor. */
type Hand = { x: number; y: number; log: (x: number, y: number, down?: boolean) => void };
const glide = async (page: Page, hand: Hand, x: number, y: number) => {
  const dist = Math.hypot(x - hand.x, y - hand.y);
  const n = Math.max(14, Math.min(40, Math.round(dist / 16)));
  const ease = (t: number) => 1 - Math.pow(1 - t, 3);
  const nx = -(y - hand.y) / (dist || 1), ny = (x - hand.x) / (dist || 1);
  const sx = hand.x, sy = hand.y;
  for (let i = 1; i <= n; i++) {
    const t = ease(i / n);
    const arc = Math.sin(t * Math.PI) * Math.min(50, dist * 0.07);
    const px = sx + (x - sx) * t + nx * arc, py = sy + (y - sy) * t + ny * arc;
    await page.mouse.move(px, py);
    hand.log(px, py);
    await page.waitForTimeout(16);
  }
  hand.x = x;
  hand.y = y;
};

/** Run steps the way a person would: the mouse travels to each target, types at a human pace. */
const perform = async (page: Page, steps: Step[], base: string, onAct?: (x: number, y: number, kind: string) => void, hand?: Hand) => {
  const human = !!hand;
  for (const s of steps) {
    switch (s.action) {
      case "goto":
        await open(page, new URL(s.path, base).href, { base_url: base });
        break;
      case "click": {
        const t = await center(page, s.selector);
        if (hand) {
          await glide(page, hand, t.x, t.y);
          onAct?.(t.x, t.y, "click");
          await page.waitForTimeout(120);
          hand.log(t.x, t.y, true);
          await page.mouse.down();
          await page.waitForTimeout(90);
          await page.mouse.up();
          hand.log(t.x, t.y, false);
        } else {
          onAct?.(t.x, t.y, "click");
          await t.el.click();
        }
        break;
      }
      case "type": {
        const t = await center(page, s.selector);
        if (hand) await glide(page, hand, t.x, t.y);
        onAct?.(t.x, t.y, "type");
        if (hand) hand.log(t.x, t.y, true);
        await t.el.click();
        if (hand) hand.log(t.x, t.y, false);
        await t.el.pressSequentially(s.text, { delay: human ? (s.delay ?? 55) : 0 });
        break;
      }
      case "press":
        await page.keyboard.press(s.key);
        break;
      case "hover": {
        const t = await center(page, s.selector);
        if (hand) await glide(page, hand, t.x, t.y);
        else await page.mouse.move(t.x, t.y);
        onAct?.(t.x, t.y, "hover");
        break;
      }
      case "select": {
        const t = await center(page, s.selector);
        onAct?.(t.x, t.y, "select");
        await t.el.selectOption(s.value);
        break;
      }
      case "scroll":
        if (s.selector) await page.locator(s.selector).first().evaluate((el: Element, y: number) => el.scrollBy({ top: y, behavior: "smooth" }), s.y);
        else await page.evaluate((y: number) => window.scrollBy({ top: y, behavior: "smooth" }), s.y);
        await page.waitForTimeout(700);
        break;
      case "wait":
        if (s.selector) await page.locator(s.selector).first().waitFor({ state: "visible", timeout: s.ms ?? 20000 });
        else await page.waitForTimeout(s.ms ?? 800);
        break;
    }
    if ("pause" in s && s.pause) await page.waitForTimeout(s.pause);
    else if (human && s.action !== "wait") await page.waitForTimeout(450);
  }
};

/* ------------------------------------------------------------------- screens */

export type ScreenReq = { id: string; path: string; steps?: Step[]; wait_for?: string; devices?: "desktop" | "mobile" | "both" };
export type ScreenResult = { id: string; title: string; url: string; desktop?: { file: string; regions: number; size: string }; mobile?: { file: string }; marked: string[]; regions: { id: string; kind: string; label: string }[] };

const marked = async (cap: Capture, abs: string, out: string) => {
  const width = cap.width > 800 ? 1000 : 600;
  return JSON.parse(await compose("mark", { src: abs, cssW: cap.width, width, regions: cap.regions, chunk: Math.round(width * 1.25), out })) as string[];
};

export const captureScreens = async (p: Project, c: Common & { pages: ScreenReq[] }) => {
  const browser = await loadChromium().launch();
  const results: ScreenResult[] = [];
  const footage: Footage[] = [];
  try {
    for (const req of c.pages) {
      const id = req.id.replace(/[^A-Za-z0-9_-]/g, "-");
      const dir = path.join(p.assets, id);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      const url = new URL(req.path, c.base_url).href;
      const which = req.devices ?? "desktop";
      const item: Footage = { id, kind: "page", url };
      const res: ScreenResult = { id, title: "", url, marked: [], regions: [] };
      for (const mobile of which === "both" ? [false, true] : [which === "mobile"]) {
        const ctx = await contextFor(browser, p, c, mobile);
        const page = await ctx.newPage();
        await open(page, url, c);
        if (req.wait_for) await page.locator(req.wait_for).first().waitFor({ state: "visible", timeout: 20000 }).catch(() => undefined);
        if (req.steps?.length) await perform(page, req.steps, c.base_url);
        const name = mobile ? "mobile.jpg" : "desktop.jpg";
        const shot = await shoot(page, path.join(dir, name));
        const cap: Capture = { src: `assets/${id}/${name}`, ...shot };
        res.title = res.title || (await page.title().catch(() => ""));
        if (mobile) {
          item.mobile = cap;
          res.mobile = { file: path.join(dir, name) };
          if (which === "mobile") {
            item.desktop = cap;
            res.regions = cap.regions.map((r) => ({ id: r.id, kind: r.kind, label: r.label }));
            res.marked = await marked(cap, path.join(dir, name), path.join(dir, "mobile-marked.jpg"));
          }
        } else {
          item.desktop = cap;
          res.desktop = { file: path.join(dir, name), regions: cap.regions.length, size: `${cap.width}x${cap.height}` };
          res.regions = cap.regions.map((r) => ({ id: r.id, kind: r.kind, label: r.label }));
          res.marked = await marked(cap, path.join(dir, name), path.join(dir, "desktop-marked.jpg"));
        }
        await ctx.close();
      }
      item.title = res.title;
      footage.push(item);
      results.push(res);
    }
  } finally {
    await browser.close();
  }
  saveFootage(p, footage);
  return results;
};

/* --------------------------------------------------------------------- flows */

export type FlowReq = Common & { id: string; start_path: string; steps: Step[]; device?: "desktop" | "mobile"; wait_for?: string };

/**
 * Record a flow as video: frames are 2x screenshots taken in a loop (sharp, ~25-30 fps),
 * timed by their timestamps; every click/type becomes a zoom target for the clip scene.
 */
export const recordFlow = async (p: Project, r: FlowReq) => {
  const id = r.id.replace(/[^A-Za-z0-9_-]/g, "-");
  const dir = path.join(p.assets, id);
  rmSync(dir, { recursive: true, force: true });
  const framesDir = path.join(dir, "frames");
  mkdirSync(framesDir, { recursive: true });
  const mobile = r.device === "mobile";
  const browser = await loadChromium().launch();
  const acts: { t: number; x: number; y: number; kind: string }[] = [];
  const mouse: { t: number; x: number; y: number; down?: boolean }[] = [];
  const frames: { file: string; t: number }[] = [];
  let firstWall = 0;
  let vw = 1440, vh = 900;
  try {
    const ctx = await contextFor(browser, p, r, mobile);
    const page = await ctx.newPage();
    ({ width: vw, height: vh } = page.viewportSize());
    await open(page, new URL(r.start_path, r.base_url).href, r);
    if (r.wait_for) await page.locator(r.wait_for).first().waitFor({ state: "visible", timeout: 20000 }).catch(() => undefined);
    const hand: Hand = { x: vw * 0.62, y: vh * 0.72, log: (x, y, down) => mouse.push({ t: performance.now(), x: x / vw, y: y / vh, down }) };
    await page.mouse.move(hand.x, hand.y);
    const cdp = await ctx.newCDPSession(page);
    // Screenshots in a loop (the screencast API is capped at 1x): full device resolution at ~25-30 fps,
    // each frame stamped with the time it was taken.
    // 1.5x keeps ~20-30 fps on a laptop; the cursor is redrawn in the film at full frame rate.
    const shotScale = mobile ? 2 : 1.5;
    let recording = true;
    let n = 0;
    const loop = (async () => {
      while (recording) {
        const at = performance.now();
        const r = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90, optimizeForSpeed: true, clip: { x: 0, y: 0, width: vw, height: vh, scale: shotScale } }).catch(() => null);
        if (!r) continue;
        if (!firstWall) firstWall = at;
        const file = path.join(framesDir, `${String(n++).padStart(5, "0")}.jpg`);
        writeFileSync(file, Buffer.from(r.data, "base64"));
        frames.push({ file, t: (at - firstWall) / 1000 });
      }
    })();
    await page.waitForTimeout(900);
    hand.log(hand.x, hand.y);
    await perform(page, r.steps, r.base_url, (x, y, kind) => acts.push({ t: performance.now(), x: x / vw, y: y / vh, kind }), hand);
    hand.log(hand.x, hand.y);
    await page.waitForTimeout(1400);
    recording = false;
    await loop;
    await ctx.close();
  } finally {
    await browser.close();
  }
  if (frames.length < 2) throw new Error("The browser sent no frames. Is the page rendering?");
  // Concat list: each frame lasts until the next one.
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(1 / 30, (frames[i + 1]?.t ?? f.t + 0.5) - f.t).toFixed(4)}`).join("\n") + `\nfile '${frames[frames.length - 1].file}'\n`;
  const listFile = path.join(dir, "frames.txt");
  writeFileSync(listFile, list);
  const out = path.join(dir, "clip.mp4");
  await run("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", listFile, "-vf", "fps=30,scale='trunc(iw/2)*2':'trunc(ih/2)*2',format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-movflags", "+faststart", out]);
  rmSync(framesDir, { recursive: true, force: true });
  rmSync(listFile, { force: true });
  const { stdout } = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", out]);
  const j = JSON.parse(stdout) as { streams: { width: number; height: number }[]; format: { duration: string } };
  const info = { width: j.streams[0].width, height: j.streams[0].height, duration: Number(j.format.duration) };
  // Action times on the video's clock (which starts at the first frame).
  const zoom = mobile ? 1.25 : 1.9;
  const track = acts.map((a) => ({ t: Math.max(0, (a.t - firstWall) / 1000 - 0.25), x: a.x, y: a.y, z: a.kind === "hover" ? zoom * 0.85 : zoom }));
  const moments = [{ id: "m1", start: 0, end: info.duration, score: 1, zooms: track }];
  const sheet = await flowSheet(out, dir, info.duration);
  const cursor = mobile ? undefined : mouse.map((m) => ({ t: Number(((m.t - firstWall) / 1000).toFixed(3)), x: Number(m.x.toFixed(4)), y: Number(m.y.toFixed(4)), ...(m.down ? { down: true } : {}) }));
  const item: Footage = { id, kind: "video", title: r.id, url: new URL(r.start_path, r.base_url).href, video: { src: `assets/${id}/clip.mp4`, ...info, cursor }, moments, track };
  saveFootage(p, [item]);
  return { id, file: out, seconds: info.duration, size: `${info.width}x${info.height}`, actions: track.map((z, i) => ({ t: Number(z.t.toFixed(2)), kind: acts[i].kind })), sheet };
};

/** Contact sheet of a recording: a frame every ~1 s, stamped with its time. */
const flowSheet = async (clip: string, dir: string, duration: number) => {
  const tmp = path.join(dir, "sheet");
  mkdirSync(tmp, { recursive: true });
  const step = Math.max(0.75, duration / 15);
  await run("ffmpeg", ["-v", "error", "-y", "-i", clip, "-vf", `fps=1/${step.toFixed(3)},scale=480:-2`, path.join(tmp, "%03d.jpg")]);
  const files = readdirSync(tmp).sort().map((f, i) => ({ file: path.join(tmp, f), label: `${(i * step).toFixed(1)}s` }));
  const out = path.join(dir, "sheet.jpg");
  await contactSheet(files, out, { cols: 4, w: 480, quality: 80 });
  rmSync(tmp, { recursive: true, force: true });
  return out;
};

export const readImage = (file: string) => (existsSync(file) ? readFileSync(file).toString("base64") : undefined);
