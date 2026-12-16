/**
 * Scenes made from the customer's own footage.
 *
 *  page    — a captured page (or uploaded screenshot) in a browser window or phone. The camera visits
 *            the regions the plan chose, scrolling the page and zooming to each, with a soft spotlight,
 *            and the cursor clicks the chosen button.
 *  clip    — a moment from an uploaded screen recording, zooming where the screen changes.
 *  rebuild — an AI reading of a screenshot, re-animated: inputs type, the button is clicked, results land.
 */
import { MOVE, beatTimes } from "./vo";
import React from "react";
import { Freeze, OffthreadVideo, useCurrentFrame, useVideoConfig } from "remotion";
import { asset } from "./asset";
import { Camera, type CamKey } from "./core/Camera";
import { Caption } from "./core/Caption";
import { Cursor, type CursorKey } from "./core/Cursor";
import { CheckDraw, CountUp, Spinner, Typed, shadow, typedEnd, useUi } from "./core/kit";
import { Mark } from "./core/Mark";
import { EASE, tween, useLayout } from "./motion";
import { FieldContext, alpha, useField, useFootage, useTheme } from "./theme";
import { Headline } from "./core/Type";
import type { Cue } from "./ui";
import type { Capture, Footage, Rebuild, Region, Scene } from "./types";

/* ================================================================== shared */

type K = { at: number; v: number };
const sample = (keys: K[], f: number) => {
  if (!keys.length) return 0;
  if (f <= keys[0].at) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (f <= b.at) return a.v + (b.v - a.v) * EASE.quintInOut((f - a.at) / Math.max(1, b.at - a.at));
  }
  return keys[keys.length - 1].v;
};
const clampN = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

type Device = { phone: boolean; x: number; y: number; w: number; h: number; ix: number; iy: number; iw: number; ih: number };

/** Where the browser window / phone sits in the frame, for a content aspect ratio (w/h). */
const placeDevice = (W: number, H: number, phone: boolean, contentAspect?: number): Device => {
  const portrait = H > W * 1.4;
  const square = !portrait && H >= W * 0.98;
  if (phone) {
    const bez = Math.round(W * 0.016) + 8;
    let iw = Math.round((portrait ? 0.62 : square ? 0.42 : 0.26) * W);
    let ih = Math.round(iw * (contentAspect ? 1 / contentAspect : 932 / 430));
    const maxH = H * (portrait ? 0.84 : 0.88);
    if (ih > maxH) {
      iw = Math.round((iw * maxH) / ih);
      ih = Math.round(maxH);
    }
    const w = iw + bez * 2, h = ih + bez * 2;
    return { phone, x: (W - w) / 2, y: (H - h) / 2, w, h, ix: bez, iy: bez, iw, ih };
  }
  const bar = Math.round(Math.min(W, H) * 0.05);
  let w = W * (square ? 0.9 : portrait ? 0.92 : 0.84);
  let h = contentAspect ? w / contentAspect + bar : H * (square ? 0.8 : portrait ? 0.6 : 0.84);
  const maxH = H * (portrait ? 0.62 : 0.86);
  if (h > maxH) {
    if (contentAspect) w = (maxH - bar) * contentAspect;
    h = maxH;
  }
  return { phone, x: (W - w) / 2, y: (H - h) / 2 + (portrait ? -H * 0.04 : 0), w, h, ix: 0, iy: bar, iw: w, ih: h - bar };
};

/** Browser chrome or phone body around a viewport. */
const DeviceFrame: React.FC<{ d: Device; url?: string; title?: string; dark: boolean; children: React.ReactNode }> = ({ d, url, title, dark, children }) => {
  const f = useCurrentFrame();
  const { font, brand } = useTheme();
  const p = tween(f, [0, 20], [0, 1], EASE.expoOut);
  const lift = { opacity: p, transform: `translateY(${(1 - p) * 50}px) scale(${0.97 + 0.03 * p})` };
  if (d.phone) {
    return (
      <div style={{ position: "absolute", left: d.x, top: d.y, width: d.w, height: d.h, borderRadius: d.ix * 3.4, background: "#0b0b0c", boxShadow: shadow(dark, 1.6), ...lift }}>
        <div style={{ position: "absolute", left: d.ix, top: d.iy, width: d.iw, height: d.ih, borderRadius: d.ix * 2.4, overflow: "hidden", background: "#000" }}>{children}</div>
        <div style={{ position: "absolute", left: "50%", top: d.iy + d.ih * 0.012, width: d.iw * 0.3, height: d.iw * 0.075, marginLeft: -d.iw * 0.15, borderRadius: 99, background: "#0b0b0c" }} />
      </div>
    );
  }
  const bar = d.iy;
  const h = (url ?? "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const host = /^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(h) ? h.replace(/^(localhost|127\.0\.0\.1)(:\d+)?/, (brand.url || "app").replace(/^https?:\/\//, "").replace(/\/$/, "")) : "";
  return (
    <div
      style={{
        position: "absolute", left: d.x, top: d.y, width: d.w, height: d.h, borderRadius: bar * 0.32, overflow: "hidden",
        background: dark ? "#111113" : "#ffffff", border: `1px solid ${dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`, boxShadow: shadow(dark, 1.5), ...lift,
      }}
    >
      <div style={{ height: bar, display: "flex", alignItems: "center", gap: bar * 0.16, padding: `0 ${bar * 0.4}px`, background: dark ? "#16161a" : "#f6f6f4", borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`, fontFamily: font }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: bar * 0.22, height: bar * 0.22, borderRadius: 99, background: dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.13)" }} />)}
        <div style={{ margin: "0 auto", height: bar * 0.6, minWidth: "38%", maxWidth: "60%", padding: `0 ${bar * 0.3}px`, borderRadius: bar * 0.18, background: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)", display: "flex", alignItems: "center", justifyContent: "center", gap: bar * 0.14, fontSize: bar * 0.3, color: dark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)", whiteSpace: "nowrap", overflow: "hidden" }}>
          {host ? (
            <svg width={bar * 0.24} height={bar * 0.24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          ) : null}
          {host || title}
        </div>
        <span style={{ width: bar * 0.9 }} />
      </div>
      <div style={{ position: "absolute", left: d.ix, top: d.iy, width: d.iw, height: d.ih, overflow: "hidden", background: dark ? "#0d0d0f" : "#fff" }}>{children}</div>
    </div>
  );
};

/** Pick a capture for the frame shape: phone capture in vertical films when there is one. */
const chooseCapture = (fx: Footage | undefined, portrait: boolean, narrated = false): { cap?: Capture; phone: boolean } => {
  if (!fx) return { phone: false };
  // Narrated beats point at the desktop capture's regions (the one the planner saw); the phone capture has its own ids.
  if (portrait && fx.mobile && !(narrated && fx.desktop)) return { cap: fx.mobile, phone: true };
  const cap = fx.desktop ?? fx.mobile;
  // A tall upload (phone screenshot) goes in a phone body.
  return { cap, phone: fx.kind === "image" && !!cap && cap.height > cap.width * 1.3 && cap.height < cap.width * 2.6 };
};

/* ==================================================================== page */

type Visit = { r: Region; at: number; until: number; click: boolean };

/** Which regions the camera visits and when. Shared by the scene and its sound cues. */
export const pagePlan = (scene: Scene, cap: Capture, D: number) => {
  const byId = new Map(cap.regions.map((r) => [r.id, r]));
  let rs = (scene.regions ?? []).map((id) => byId.get(id)).filter((r): r is Region => !!r);
  const click = scene.click ? byId.get(scene.click) : undefined;
  if (click && !rs.includes(click)) rs.push(click);
  if (!rs.length && cap.regions.length) {
    const h = cap.regions.find((r) => r.kind === "heading");
    const b = cap.regions.find((r) => r.kind === "button" && (!h || r.y > h.y));
    rs = [h, b].filter((r): r is Region => !!r);
  }
  let visits: Visit[];
  let outro = 30;
  if (scene.beats?.length) {
    // Narrated: each region is on screen exactly while its own line is spoken.
    const t = beatTimes(scene).beats;
    visits = t.filter((b) => byId.has(b.region)).map((b) => ({ r: byId.get(b.region)!, at: b.at, until: b.until, click: b.region === scene.click }));
    const last = visits[visits.length - 1];
    if (click && !visits.some((v) => v.click)) {
      const at = last ? last.until : 18;
      visits.push({ r: click, at, until: at + 60, click: true });
    }
    outro = Math.max(20, D - (visits[visits.length - 1]?.until ?? 18));
  } else {
    const intro = 18;
    const L = (D - intro - outro) / Math.max(1, rs.length);
    visits = rs.map((r, i) => ({ r, at: intro + i * L, until: intro + (i + 1) * L, click: r === click }));
  }
  const cv = visits.find((v) => v.click);
  const clickAt = cv ? Math.round(cv.at + Math.min(cv.until - cv.at - 14, MOVE + 16)) : undefined;
  return { visits, clickAt, outro };
};

export const pageCues = (scene: Scene, fx: Footage | undefined, D: number, portrait: boolean): Cue[] => {
  const { cap } = chooseCapture(fx, portrait, !!scene.beats?.length);
  if (!cap) return [];
  const { visits, clickAt } = pagePlan(scene, cap, D);
  const cues: Cue[] = visits.slice(1).map((v) => ({ at: Math.round(v.at), sfx: "swipe" as const, vol: 0.35 }));
  if (clickAt !== undefined) cues.push({ at: clickAt, sfx: "click" });
  return cues;
};

export const PageScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { portrait } = useLayout();
  const fx = useFootage(scene.asset);
  const { cap, phone } = chooseCapture(fx, portrait, !!scene.beats?.length);
  const ui = useUi();
  if (!fx || !cap) return <Missing what="page capture" />;

  const dev = placeDevice(W, H, phone);
  const k = dev.iw / cap.width; // CSS px → frame px
  const vpH = dev.ih / k; // visible page height in CSS px
  const maxScroll = Math.max(0, cap.height - vpH);
  const { visits, clickAt, outro } = pagePlan(scene, cap, D);

  const target = (r: Region) => {
    const scroll = clampN(r.y + r.h / 2 - vpH / 2, 0, maxScroll);
    const z = r.kind === "nav" ? 1.35 : clampN(Math.min((W * 0.58) / (r.w * k), (H * 0.5) / (r.h * k)), 1.15, phone ? 1.6 : 2.2);
    let cx = dev.x + dev.ix + (r.x + r.w / 2) * k;
    let cy = dev.y + dev.iy + (r.y + r.h / 2 - scroll) * k;
    const hw = W / (2 * z), hh = H / (2 * z);
    cx = dev.w > 2 * hw ? clampN(cx, dev.x + hw, dev.x + dev.w - hw) : dev.x + dev.w / 2;
    cy = dev.h > 2 * hh ? clampN(cy, dev.y + hh, dev.y + dev.h - hh) : dev.y + dev.h / 2;
    return { scroll, z, x: cx / W, y: cy / H };
  };

  const cam: CamKey[] = [{ at: 0, zoom: 1, x: 0.5, y: 0.5 }];
  const scr: K[] = [{ at: 0, v: 0 }];
  if (!visits.length && maxScroll > 0) {
    // No regions (plain upload): a slow read down the page.
    cam.push({ at: D, zoom: 1.12, x: 0.5, y: 0.5 });
    scr.push({ at: 14, v: 0 }, { at: D - 20, v: Math.min(maxScroll, vpH * 1.5) });
  }
  visits.forEach((v) => {
    const t = target(v.r);
    const last = cam[cam.length - 1];
    cam.push({ ...last, at: Math.max(last.at + 1, v.at) }, { at: v.at + MOVE, zoom: t.z, x: t.x, y: t.y }, { at: v.until - 1, zoom: t.z * 1.035, x: t.x, y: t.y });
    const ls = scr[scr.length - 1];
    scr.push({ at: Math.max(ls.at + 1, v.at), v: ls.v }, { at: v.at + MOVE, v: t.scroll });
  });
  if (visits.length) {
    const last = cam[cam.length - 1];
    cam.push({ ...last, at: Math.max(last.at + 1, D - outro) }, { at: D - 4, zoom: 1, x: 0.5, y: 0.5 });
  }
  const scroll = sample(scr, f);

  // Spotlight on the region being shown: everything else dims a touch.
  const spot = visits
    .map((v) => ({ v, a: Math.min(tween(f, [v.at + MOVE - 4, v.at + MOVE + 8], [0, 1]), 1 - tween(f, [v.until - 6, v.until + 4], [0, 1])) }))
    .find((s) => s.a > 0.01);

  const cv = visits.find((v) => v.click);
  const cursorKeys: CursorKey[] = [];
  if (cv && clickAt !== undefined) {
    const t = target(cv.r);
    const px = dev.x + dev.ix + (cv.r.x + cv.r.w * 0.55) * k;
    const py = dev.y + dev.iy + (cv.r.y + cv.r.h * 0.6 - t.scroll) * k;
    cursorKeys.push({ at: clickAt - 24, x: px + W * 0.12, y: py + H * 0.12 }, { at: clickAt - 2, x: px, y: py }, { at: clickAt, x: px, y: py, click: true }, { at: clickAt + 30, x: px + 24, y: py + 30 });
  }
  const press = clickAt !== undefined ? Math.max(0, Math.sin(clampN((f - clickAt) / 8, 0, 1) * Math.PI)) : 0;

  return (
    <>
      <Camera keys={cam} stageW={W} stageH={H} blur={0.3}>
        <DeviceFrame d={dev} url={fx.url} title={fx.title} dark={ui.dark}>
          <div style={{ position: "absolute", left: 0, top: -scroll * k, width: dev.iw, height: cap.height * k }}>
            <img src={asset(cap.src)} style={{ width: "100%", height: "100%", display: "block" }} />
            {spot ? (
              <div
                style={{
                  position: "absolute", left: spot.v.r.x * k - 8, top: spot.v.r.y * k - 8, width: spot.v.r.w * k + 16, height: spot.v.r.h * k + 16, borderRadius: 12,
                  boxShadow: `0 0 0 9999px rgba(0,0,0,${0.22 * spot.a})`,
                }}
              />
            ) : null}
            {cv && press > 0 ? (
              <div style={{ position: "absolute", left: cv.r.x * k, top: cv.r.y * k, width: cv.r.w * k, height: cv.r.h * k, borderRadius: 10, background: `rgba(0,0,0,${0.16 * press})` }} />
            ) : null}
          </div>
        </DeviceFrame>
        {cursorKeys.length ? <Cursor keys={cursorKeys} size={Math.round(W * 0.016)} showAt={cursorKeys[0].at} hideAt={(clickAt ?? 0) + 34} /> : null}
      </Camera>
      {scene.headline ? <Caption text={scene.headline} /> : null}
    </>
  );
};

/* ==================================================================== clip */

export const ClipScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D, fps } = useVideoConfig();
  const fx = useFootage(scene.asset);
  const ui = useUi();
  const { brand } = useTheme();
  const v = fx?.video;
  if (!fx || !v) return <Missing what="recording" />;
  const moment = fx.moments?.find((m) => m.id === scene.moment);
  const start = scene.clipStart ?? moment?.start ?? 0;
  const end = scene.clipEnd ?? moment?.end ?? Math.min(v.duration, start + D / fps);
  const avail = Math.max(1, Math.floor((end - start) * fps));
  // Show only the clean product area (bars, burned-in subtitles and banners cropped off).
  const c = v.clean ?? { x: 0, y: 0, w: v.width, h: v.height };
  const phone = c.h > c.w * 1.2;
  const dev = placeDevice(W, H, phone, c.w / c.h);
  const inClean = (z: { x: number; y: number }) => ({ x: clampN((z.x * v.width - c.x) / c.w, 0, 1), y: clampN((z.y * v.height - c.y) / c.h, 0, 1) });

  // Zoom keys from the moment's activity: ease in to where the screen changes, then back out.
  const zooms = (fx.track ?? (fx.moments ?? []).flatMap((m) => m.zooms))
    .filter((z) => z.t >= start && z.t < end - 0.3)
    .map((z) => ({ ...z, ...inClean(z) }));
  const cam: CamKey[] = [{ at: 0, zoom: 1, x: 0.5, y: 0.5 }];
  zooms.forEach((z, i) => {
    const at = Math.round((z.t - start) * fps);
    const next = zooms[i + 1] ? Math.round((zooms[i + 1].t - start) * fps) : D;
    const zoom = phone ? Math.min(1.4, z.z) : z.z;
    let x = (dev.x + dev.ix + z.x * dev.iw) / W;
    let y = (dev.y + dev.iy + z.y * dev.ih) / H;
    x = clampN(x, 0.5 / zoom, 1 - 0.5 / zoom);
    y = clampN(y, 0.5 / zoom, 1 - 0.5 / zoom);
    const last = cam[cam.length - 1];
    if (at - 10 <= last.at) return;
    cam.push({ ...last, at: at - 10 }, { at: at + 12, zoom, x, y });
    if (next - at > 75) cam.push({ at: at + 54, zoom, x, y }, { at: at + 54 + MOVE, zoom: 1, x: 0.5, y: 0.5 });
  });
  const last = cam[cam.length - 1];
  if (last.zoom !== 1 && last.at < D - 30) cam.push({ ...last, at: D - 30 }, { at: D - 4, zoom: 1, x: 0.5, y: 0.5 });

  return (
    <>
      <Camera keys={cam} stageW={W} stageH={H} blur={0.3}>
        <DeviceFrame d={dev} url={brand.url} dark={ui.dark}>
          <Freeze frame={avail - 1} active={f >= avail}>
            <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
              <OffthreadVideo
                src={asset(v.src)}
                startFrom={Math.round(start * fps)}
                muted
                style={{ position: "absolute", left: `${(-c.x / c.w) * 100}%`, top: `${(-c.y / c.h) * 100}%`, width: `${(v.width / c.w) * 100}%`, height: `${(v.height / c.h) * 100}%` }}
              />
              {v.cursor?.length ? <ClipCursor path={v.cursor} t={start + Math.min(f, avail - 1) / fps} v={v} c={c} w={dev.iw} /> : null}
            </div>
          </Freeze>
        </DeviceFrame>
      </Camera>
      {scene.headline ? <Caption text={scene.headline} /> : null}
    </>
  );
};

/** The recorded mouse, redrawn at full frame rate over the clip (the recording itself has no cursor). */
const ClipCursor: React.FC<{ path: { t: number; x: number; y: number; down?: boolean }[]; t: number; v: { width: number; height: number }; c: { x: number; y: number; w: number; h: number }; w: number }> = ({ path, t, v, c, w }) => {
  if (t < path[0].t - 0.4) return null;
  let i = path.findIndex((p) => p.t > t);
  if (i === -1) i = path.length;
  const a = path[Math.max(0, i - 1)];
  const b = path[Math.min(path.length - 1, i)];
  const k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
  const x = a.x + (b.x - a.x) * k;
  const y = a.y + (b.y - a.y) * k;
  // ~26 CSS px on a 1440-wide desktop recording; a fingertip-sized pointer on a phone recording.
  const size = w * (v.width / c.w) * (v.width > v.height ? 26 / 1440 : 0.07);
  const down = a.down ?? false;
  const appear = Math.min(1, (t - (path[0].t - 0.4)) / 0.3);
  return (
    <div style={{ position: "absolute", left: `${((x * v.width - c.x) / c.w) * 100}%`, top: `${((y * v.height - c.y) / c.h) * 100}%`, width: size, height: size, marginLeft: -size * 0.12, marginTop: -size * 0.08, opacity: appear, transform: `scale(${down ? 0.84 : 1})`, transformOrigin: "15% 10%", filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.3))", pointerEvents: "none" }}>
      <svg width={size} height={size} viewBox="0 0 24 24"><path d="M4 2.5l15 9.2-6.6 1.4 3.9 7.3-2.9 1.5-3.9-7.4L4.6 19z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </div>
  );
};

/* ================================================================= rebuild */

type Block = Rebuild["blocks"][number] & { y: number; h: number; at: number; clickAt?: number; typeAt?: number; typeEnd?: number; doneAt?: number };

const BLOCK_H: Record<Rebuild["blocks"][number]["kind"], (b: Rebuild["blocks"][number]) => number> = {
  input: () => 104,
  button: (b) => (b.value ? 150 : 60),
  text: () => 64,
  list: (b) => 34 + 54 * Math.min(4, b.items?.length ?? 3),
  cards: () => 168,
  stat: () => 124,
  chips: () => 70,
};

/** Lay the blocks out top to bottom and give each its moment. Shared by the scene and its cues. */
export const rebuildPlan = (rb: Rebuild, D: number, innerH: number) => {
  let y = 118;
  const fit: Block[] = [];
  for (const b of rb.blocks) {
    const h = BLOCK_H[b.kind](b);
    if (y + h > innerH - 40) break;
    fit.push({ ...b, y, h, at: 0 });
    y += h + 26;
  }
  const n = Math.max(1, fit.length);
  const L = (D - 46) / n;
  fit.forEach((b, i) => {
    b.at = Math.round(18 + i * L);
    if (b.kind === "input") {
      b.clickAt = b.at + 8;
      b.typeAt = b.at + 14;
      const cps = Math.max(16, Math.min(40, ((b.value ?? "").length / Math.max(10, L - 26)) * 30));
      b.typeEnd = Math.round(typedEnd(b.value ?? "", b.typeAt, cps));
    }
    if (b.kind === "button") {
      b.clickAt = b.at + 14;
      b.doneAt = b.clickAt + 26;
    }
  });
  return fit;
};

export const rebuildCues = (fx: Footage | undefined, D: number): Cue[] => {
  if (!fx?.rebuild) return [];
  const cues: Cue[] = [];
  const rb = isTrue(fx) ? { ...fx.rebuild, blocks: [...fx.rebuild.blocks].sort((a, b) => a.box!.y - b.box!.y) } : fx.rebuild;
  rebuildPlan(rb, D, isTrue(fx) ? 1e6 : 900).forEach((b) => {
    if (b.clickAt !== undefined) cues.push({ at: b.clickAt, sfx: "click" });
    if (b.typeAt !== undefined && b.typeEnd !== undefined && b.value) cues.push({ at: b.typeAt, sfx: "type", len: b.typeEnd - b.typeAt });
    if (b.doneAt !== undefined) cues.push({ at: b.doneAt, sfx: "success" });
    if (b.kind === "cards" || b.kind === "chips") cues.push({ at: b.at, sfx: "pop", vol: 0.5 });
  });
  return cues;
};

const RebuildBlock: React.FC<{ b: Block; w: number }> = ({ b, w }) => {
  const f = useCurrentFrame();
  const ui = useUi();
  const p = tween(f, [b.at - 6, b.at + 10], [0, 1], EASE.expoOut);
  const rise = { opacity: p, transform: `translateY(${(1 - p) * 14}px)` };
  const label = <div style={{ fontSize: 16, fontWeight: 500, color: ui.text2, marginBottom: 10 }}>{b.label}</div>;
  switch (b.kind) {
    case "input": {
      const focus = f >= (b.clickAt ?? 1e9) && f < (b.typeEnd ?? 0) + 20;
      return (
        <div style={rise}>
          {label}
          <div style={{ height: 60, borderRadius: 12, border: `1px solid ${focus ? ui.accent : ui.border}`, boxShadow: focus ? `0 0 0 4px ${alpha(ui.accent, 0.14)}` : "none", background: ui.surface, display: "flex", alignItems: "center", padding: "0 18px", fontSize: 20 }}>
            <Typed text={b.value ?? ""} start={b.typeAt ?? 0} cps={Math.max(16, ((b.value ?? "").length / Math.max(1, (b.typeEnd ?? 30) - (b.typeAt ?? 0))) * 30)} focusUntil={(b.typeEnd ?? 0) + 18} />
          </div>
        </div>
      );
    }
    case "button": {
      const d = f - (b.clickAt ?? 1e9);
      const pressed = d >= 0 && d < 7 ? Math.sin((d / 7) * Math.PI) : 0;
      const loading = d >= 4 && f < (b.doneAt ?? 0);
      const rp = tween(f, [b.doneAt ?? 1e9, (b.doneAt ?? 1e9) + 14], [0, 1], EASE.expoOut);
      return (
        <div style={rise}>
          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10, minWidth: 220, height: 60, padding: "0 30px", borderRadius: 12, background: ui.accent, color: ui.onAccent, fontWeight: 600, fontSize: 20, transform: `scale(${1 - pressed * 0.04})`, filter: pressed ? "brightness(0.92)" : undefined }}>
            {loading ? <Spinner size={22} color={ui.onAccent} /> : b.label}
          </div>
          {b.value ? (
            <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", borderRadius: 12, background: ui.successBg, color: ui.text, fontSize: 19, opacity: rp, transform: `translateY(${(1 - rp) * 12}px)`, maxWidth: w }}>
              <CheckDraw size={26} color="#fff" circle={ui.success} progress={rp} />
              <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.value}</span>
            </div>
          ) : null}
        </div>
      );
    }
    case "text":
      return <div style={{ ...rise, fontSize: 20, lineHeight: 1.45, color: ui.text2, maxWidth: w * 0.9 }}>{b.value || b.label}</div>;
    case "list":
      return (
        <div style={rise}>
          {label}
          {(b.items ?? []).slice(0, 4).map((it, i) => {
            const q = tween(f, [b.at + 6 + i * 7, b.at + 18 + i * 7], [0, 1], EASE.expoOut);
            return (
              <div key={i} style={{ height: 46, marginBottom: 8, borderRadius: 10, border: `1px solid ${ui.border}`, background: ui.surface, display: "flex", alignItems: "center", gap: 12, padding: "0 16px", fontSize: 18, opacity: q, transform: `translateX(${(1 - q) * 24}px)` }}>
                <CheckDraw size={20} color={ui.accent} progress={q} />
                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it}</span>
              </div>
            );
          })}
        </div>
      );
    case "cards": {
      const items = (b.items?.length ? b.items : [b.label]).slice(0, 3);
      return (
        <div style={{ display: "flex", gap: 18 }}>
          {items.map((it, i) => {
            const q = tween(f, [b.at + i * 6, b.at + 16 + i * 6], [0, 1], EASE.backOut);
            return (
              <div key={i} style={{ flex: 1, height: 150, borderRadius: 14, border: `1px solid ${ui.border}`, background: ui.surface, boxShadow: shadow(ui.dark, 0.5), padding: 20, display: "flex", flexDirection: "column", justifyContent: "space-between", opacity: Math.min(1, q * 1.4), transform: `translateY(${(1 - q) * 30}px)` }}>
                <span style={{ width: 34, height: 34, borderRadius: 9, background: alpha(ui.accent, 0.14) }} />
                <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: "-0.01em" }}>{it}</span>
              </div>
            );
          })}
        </div>
      );
    }
    case "stat":
      return (
        <div style={rise}>
          {label}
          <div style={{ fontSize: 64, fontWeight: 650, letterSpacing: "-0.04em", lineHeight: 1 }}>
            <CountUp value={b.value ?? "0"} start={b.at} />
          </div>
        </div>
      );
    case "chips":
      return (
        <div style={rise}>
          {label}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {(b.items ?? []).slice(0, 6).map((it, i) => {
              const q = tween(f, [b.at + 4 + i * 4, b.at + 14 + i * 4], [0, 1], EASE.backOut);
              return <span key={i} style={{ padding: "8px 16px", borderRadius: 99, background: alpha(ui.accent, 0.12), color: ui.text, fontSize: 17, fontWeight: 500, transform: `scale(${q})`, display: "inline-block" }}>{it}</span>;
            })}
          </div>
        </div>
      );
  }
};

/** Every block was located in the screenshot: animate the real screenshot in place instead of redrawing it. */
const isTrue = (fx?: Footage) => !!fx?.desktop && !!fx.rebuild?.blocks.length && fx.rebuild.blocks.every((b) => b.box && b.fill);

/**
 * Screenshot-true rebuild: the customer's own screen, pixel for pixel. Inputs are cleared and typed into,
 * the button is pressed, and everything after it is covered with its own background colour, then wiped
 * open when the button's work is done. The camera moves to each block as it comes alive.
 */
const RebuildTrue: React.FC<{ scene: Scene; fx: Footage }> = ({ scene, fx }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { portrait } = useLayout();
  const ui = useUi();
  const { font } = useTheme();
  const cap = fx.desktop!;
  const rb = fx.rebuild!;
  const blocks = rebuildPlan({ ...rb, blocks: [...rb.blocks].sort((a, b) => a.box!.y - b.box!.y) }, D, 1e6);
  const btn = blocks.findIndex((b) => b.kind === "button");
  // Stage and window sized to the screenshot's aspect.
  const stage = portrait ? { w: 1080, h: 1500 } : { w: 1920, h: 1200 };
  const bar = 44;
  const aspect = cap.width / cap.height;
  let ww = portrait ? 980 : 1560;
  let wh = ww / aspect + bar;
  const maxH = stage.h - 160;
  if (wh > maxH) (wh = maxH), (ww = (wh - bar) * aspect);
  const win = { x: (stage.w - ww) / 2, y: (stage.h - wh) / 2, w: ww, h: wh };
  const px = (b: Block) => ({ x: b.box!.x * ww, y: b.box!.y * (wh - bar), w: b.box!.w * ww, h: b.box!.h * (wh - bar) });

  const cam: CamKey[] = [{ at: 0, zoom: 1, x: 0.5, y: 0.5 }];
  const Z = portrait ? 1.9 : 1.6;
  blocks.forEach((b) => {
    const r = px(b);
    const cx = (win.x + r.x + Math.min(r.w, 700) / 2) / stage.w;
    const cy = (win.y + bar + r.y + r.h / 2) / stage.h;
    const last = cam[cam.length - 1];
    cam.push({ ...last, at: Math.max(last.at + 1, b.at - 10) }, { at: b.at + 14, zoom: Z, x: clampN(cx, 0.5 / Z, 1 - 0.5 / Z), y: clampN(cy, 0.5 / Z, 1 - 0.5 / Z) });
  });
  const lastK = cam[cam.length - 1];
  cam.push({ ...lastK, at: Math.max(lastK.at + 1, D - 30) }, { at: D - 4, zoom: 1, x: 0.5, y: 0.5 });

  const keys: CursorKey[] = [];
  blocks.forEach((b) => {
    if (b.clickAt === undefined) return;
    const r = px(b);
    const x = win.x + r.x + Math.min(r.w * 0.5, 180), y = win.y + bar + r.y + r.h * 0.55;
    keys.push({ at: b.clickAt - 16, x: x + 90, y: y + 70 }, { at: b.clickAt - 1, x, y }, { at: b.clickAt, x, y, click: true });
  });
  if (keys.length) keys.push({ ...keys[keys.length - 1], at: keys[keys.length - 1].at + 30, x: keys[keys.length - 1].x + 30, y: keys[keys.length - 1].y + 40, click: false });
  const revealAt = btn >= 0 ? blocks[btn].doneAt ?? 0 : 0;

  return (
    <>
      <Camera keys={cam} stageW={stage.w} stageH={stage.h} blur={0.3}>
        <div style={{ position: "absolute", left: win.x, top: win.y, width: win.w, height: win.h, borderRadius: 14, overflow: "hidden", border: `1px solid ${ui.border}`, boxShadow: shadow(ui.dark, 1.4), fontFamily: font }}>
          <div style={{ height: bar, display: "flex", alignItems: "center", gap: 8, padding: "0 18px", background: ui.dark ? "#16171b" : "#f3f3f1", borderBottom: `1px solid ${ui.border}` }}>
            {[0, 1, 2].map((i) => <span key={i} style={{ width: 11, height: 11, borderRadius: 99, background: ui.dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.14)" }} />)}
            <span style={{ margin: "0 auto", fontSize: 14, color: ui.text3, transform: "translateX(-26px)" }}>{rb.app}</span>
          </div>
          <div style={{ position: "absolute", left: 0, top: bar, width: ww, height: wh - bar }}>
            <img src={asset(cap.src)} style={{ width: "100%", height: "100%", display: "block" }} />
            {blocks.map((b, i) => {
              const r = px(b);
              const fs = Math.max(13, Math.min(26, r.h * 0.42));
              if (b.kind === "input") {
                // Clear the field, then type the value into it.
                const focus = f >= (b.clickAt ?? 1e9) && f < (b.typeEnd ?? 0) + 20;
                const inset = Math.min(6, r.h * 0.15);
                return (
                  <div key={i} style={{ position: "absolute", left: r.x + inset, top: r.y + inset, width: r.w - inset * 2, height: r.h - inset * 2, background: b.fill, borderRadius: 6, display: "flex", alignItems: "center", padding: `0 ${Math.max(8, r.h * 0.25)}px`, fontSize: fs, color: b.ink, boxShadow: focus ? `0 0 0 3px ${alpha(ui.accent, 0.35)}` : "none", overflow: "hidden", whiteSpace: "nowrap" }}>
                    <Typed text={b.value ?? ""} start={b.typeAt ?? 0} cps={Math.max(16, ((b.value ?? "").length / Math.max(1, (b.typeEnd ?? 30) - (b.typeAt ?? 0))) * 30)} focusUntil={(b.typeEnd ?? 0) + 18} />
                  </div>
                );
              }
              if (b.kind === "button") {
                const d = f - (b.clickAt ?? 1e9);
                const pressed = d >= 0 && d < 8 ? Math.sin((d / 8) * Math.PI) : 0;
                return pressed ? <div key={i} style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: 8, background: "rgba(0,0,0,0.18)", transform: `scale(${1 - pressed * 0.03})` }} /> : null;
              }
              // Results: covered until revealed (after the button's work, else on their own beat), then wiped open.
              // Plain text and stats above the action are part of the page, not results: never hidden.
              const isResult = (btn >= 0 && i > btn) || b.kind === "cards" || b.kind === "list" || b.kind === "chips";
              if (!isResult) return null;
              const at = i > btn && btn >= 0 ? Math.max(revealAt + (i - btn - 1) * 8, b.at) : b.at;
              const p = tween(f, [at - 4, at + 16], [0, 1], EASE.expoOut);
              if (p >= 1) return null;
              return <div key={i} style={{ position: "absolute", left: r.x - 2, top: r.y - 2 + (r.h + 4) * p, width: r.w + 4, height: (r.h + 4) * (1 - p), background: b.fill }} />;
            })}
          </div>
        </div>
        {keys.length ? <Cursor keys={keys} size={30} showAt={keys[0].at} hideAt={keys[keys.length - 1].at} /> : null}
      </Camera>
      {scene.headline ? <Caption text={scene.headline} /> : null}
    </>
  );
};

export const RebuildScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { width: W, height: H, durationInFrames: D } = useVideoConfig();
  const { portrait } = useLayout();
  const fx = useFootage(scene.asset);
  const ui = useUi();
  const { font } = useTheme();
  const rb = fx?.rebuild;
  if (!rb) return <Missing what="AI rebuild" />;
  if (isTrue(fx)) return <RebuildTrue scene={scene} fx={fx!} />;

  const stage = portrait ? { w: 1080, h: 1500 } : { w: 1920, h: 1200 };
  const win = portrait ? { x: 60, y: 90, w: 960, h: 1320 } : { x: 210, y: 110, w: 1500, h: 980 };
  const side = !portrait && rb.nav.length ? 250 : 0;
  const bar = 48;
  const mainX = side + 64, mainW = win.w - side - 128;
  const blocks = rebuildPlan(rb, D, win.h - bar);

  const cam: CamKey[] = [{ at: 0, zoom: 1, x: 0.5, y: 0.5 }];
  const Z = portrait ? 1.25 : 1.35;
  blocks.forEach((b) => {
    const cy = (win.y + bar + b.y + b.h / 2) / stage.h;
    const cx = (win.x + mainX + Math.min(mainW, 900) / 2) / stage.w;
    const last = cam[cam.length - 1];
    cam.push({ ...last, at: Math.max(last.at + 1, b.at - 10) }, { at: b.at + 14, zoom: Z, x: clampN(cx, 0.5 / Z, 1 - 0.5 / Z), y: clampN(cy, 0.5 / Z, 1 - 0.5 / Z) });
  });
  const last = cam[cam.length - 1];
  cam.push({ ...last, at: Math.max(last.at + 1, D - 30) }, { at: D - 4, zoom: 1, x: 0.5, y: 0.5 });

  const keys: CursorKey[] = [];
  blocks.forEach((b) => {
    if (b.clickAt === undefined) return;
    const x = win.x + mainX + (b.kind === "button" ? 150 : 260);
    const y = win.y + bar + b.y + (b.kind === "input" ? 66 : 30);
    keys.push({ at: b.clickAt - 16, x: x + 90, y: y + 70 }, { at: b.clickAt - 1, x, y }, { at: b.clickAt, x, y, click: true });
  });
  if (keys.length) keys.push({ ...keys[keys.length - 1], at: keys[keys.length - 1].at + 30, x: keys[keys.length - 1].x + 30, y: keys[keys.length - 1].y + 40, click: false });

  return (
    <>
      <Camera keys={cam} stageW={stage.w} stageH={stage.h} blur={0.35}>
        <div style={{ position: "absolute", left: win.x, top: win.y, width: win.w, height: win.h, borderRadius: 16, overflow: "hidden", background: ui.bg, border: `1px solid ${ui.border}`, boxShadow: shadow(ui.dark, 1.4), fontFamily: font, color: ui.text }}>
          <div style={{ height: bar, display: "flex", alignItems: "center", gap: 8, padding: "0 18px", borderBottom: `1px solid ${ui.border}`, background: ui.dark ? "#111113" : "#fbfbfa" }}>
            {[0, 1, 2].map((i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 99, background: ui.dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)" }} />)}
            <span style={{ margin: "0 auto", fontSize: 15, color: ui.text3, fontWeight: 500, transform: "translateX(-26px)" }}>{rb.app}</span>
          </div>
          {side ? (
            <div style={{ position: "absolute", left: 0, top: bar, bottom: 0, width: side, borderRight: `1px solid ${ui.border}`, background: ui.subtle, padding: "28px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 650, fontSize: 19, marginBottom: 28, padding: "0 10px" }}>
                <Mark size={24} color={ui.text} /> {rb.app.split(/[·|-]/)[0].trim()}
              </div>
              {rb.nav.slice(0, 6).map((n, i) => (
                <div key={i} style={{ padding: "11px 12px", borderRadius: 9, fontSize: 16, fontWeight: 500, color: i === 0 ? ui.text : ui.text2, background: i === 0 ? alpha(ui.accent, 0.12) : "transparent", marginBottom: 4 }}>{n}</div>
              ))}
            </div>
          ) : null}
          <div style={{ position: "absolute", left: mainX, top: bar + 44, fontSize: 34, fontWeight: 650, letterSpacing: "-0.03em" }}>{rb.title}</div>
          {blocks.map((b, i) => (
            <div key={i} style={{ position: "absolute", left: mainX, top: bar + b.y, width: mainW }}>
              <RebuildBlock b={b} w={mainW} />
            </div>
          ))}
        </div>
        {keys.length ? <Cursor keys={keys} size={30} showAt={keys[0].at} hideAt={keys[keys.length - 1].at} /> : null}
      </Camera>
      {scene.headline ? <Caption text={scene.headline} /> : null}
    </>
  );
};

/* ================================================================= missing */

const Missing: React.FC<{ what: string }> = ({ what }) => {
  const ui = useUi();
  return <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: ui.text3, fontSize: 32 }}>No {what} for this scene</div>;
};

/* ==================================================================== hook */

/**
 * The opening: one short, sharp line in big type over the product's most striking moment
 * (full-bleed, darkened, slowly pushing in). Without footage it plays on the ink field.
 */
export const HookScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames: D, fps } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const fx = useFootage(scene.asset);
  const field = useField();
  const v = fx?.video;
  const img = !v ? (fx?.desktop ?? fx?.mobile) : undefined;
  const start = scene.clipStart ?? 0;
  const avail = v ? Math.max(1, Math.floor(((scene.clipEnd ?? start + D / fps) - start) * fps)) : 0;
  const push = 1.04 + tween(f, [0, D], [0, 0.1], (t) => t);
  const words = scene.headline.replace(/\n/g, " ").split(" ").length;
  const size = words <= 4 ? (landscape ? 176 : portrait ? 132 : 130) : landscape ? 132 : portrait ? 108 : 100;
  const bgOn = tween(f, [0, 10], [0, 1]);
  return (
    <>
      {v || img ? (
        <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, opacity: bgOn }}>
          {v ? (
            <Freeze frame={avail - 1} active={f >= avail}>
              <OffthreadVideo src={asset(v.src)} startFrom={Math.round(start * fps)} muted style={{ width: W, height: H, objectFit: "cover", filter: "blur(4px)" }} />
            </Freeze>
          ) : (
            <img src={asset(img!.src)} style={{ width: W, height: H, objectFit: "cover", objectPosition: "top", filter: "blur(14px)" }} />
          )}
          <div style={{ position: "absolute", inset: 0, background: v ? "linear-gradient(180deg, rgba(4,6,12,.66), rgba(4,6,12,.84))" : "linear-gradient(180deg, rgba(4,6,12,.72), rgba(4,6,12,.88))" }} />
        </div>
      ) : null}
      <FieldContext.Provider value={v || img ? { ...field, fg: "#ffffff", muted: "rgba(255,255,255,.7)", dark: true } : field}>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: portrait ? "0 70px" : "0 140px", textAlign: "center" }}>
          <Headline text={scene.headline} highlight={scene.highlight} size={size} align="center" />
        </div>
      </FieldContext.Provider>
    </>
  );
};
