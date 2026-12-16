/**
 * Film file → finished videos: voice-over, score, render per aspect ratio, loudness master,
 * auto QA, thumbnails. Also stills and contact sheets, so an agent can look at its own cut.
 */
import path from "node:path";
import os from "node:os";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { DIMENSIONS, TRANSITION_FRAMES, sceneStarts, totalDuration, type Aspect, type VideoSpec } from "../src/remotion/types";
import { templateMeta } from "../src/remotion/templates/meta";
import { applyVoice } from "../src/remotion/vo";
import { browserExecutable } from "../server/remotion";
import { LOCAL_VOICE, attachWordTimes, elevenAvailable, voiceSpec } from "../server/voice";
import { scoreSpec, type Mood } from "../server/music";
import { loadFilm, toSpec, type Film } from "./film";
import { projectBundle } from "./bundle";
import { serveFor } from "./serve";
import { filmPath, type Project } from "./project";
import { contactSheet as makeSheet } from "./sheet";
import { master, qa, type QaReport } from "./qa";
export type { QaCheck, QaReport } from "./qa";

const tag = (a: Aspect) => a.replace(":", "x");
const log = (m: string) => process.stderr.write(`[launchcut] ${m}\n`);

/** Voices, music and serving: the spec exactly as it will render. Cached by the film's content. */
export const prepare = async (p: Project, film: Film, aspect?: Aspect, opts: { music?: boolean } = {}) => {
  const { info } = await projectBundle(p);
  let spec = toSpec(film, p, aspect, info);
  const eleven = await elevenAvailable();
  const notes: string[] = [];
  if (!eleven) {
    const local = (v: string) => (LOCAL_VOICE[v] ?? v) as VideoSpec["brand"]["voice"];
    spec = { ...spec, brand: { ...spec.brand, voice: local(spec.brand.voice) }, scenes: spec.scenes.map((s) => (s.voice ? { ...s, voice: local(s.voice) } : s)) };
    notes.push("No ElevenLabs key: narrated with the local Kokoro voice and a built-in music track. Set ELEVENLABS_API_KEY for studio voices and an original score.");
  }
  // Voice first (cached per line): the narration sets the length of every scene, stills included.
  const table = spec.voiceover ? await voiceSpec(spec, (id) => log(`voiced ${id}`)) : {};
  spec = applyVoice(spec, table);
  if (spec.voiceover && spec.template === "social" && eleven) spec = await attachWordTimes(spec);
  if (film.music === "auto" && eleven && opts.music !== false) {
    const mood = (templateMeta(spec.template)?.mood ?? "premium") as Mood;
    spec = await scoreSpec(spec, mood).catch((e) => (notes.push(`Music failed (${(e as Error).message.slice(0, 120)}); used a built-in track.`), spec));
  }
  spec = { ...spec, serve: await serveFor(p.dir) };
  return { spec, notes };
};

const concurrency = () => Number(process.env.RENDER_CONCURRENCY ?? Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2))));

/** Frame where a scene has settled (its transition done, its animation well under way). */
export const settledFrame = (spec: VideoSpec, i: number, at = 0.62) => {
  const st = sceneStarts(spec)[i];
  const s = spec.scenes[i];
  const lead = i ? TRANSITION_FRAMES[s.transition] : 0;
  return Math.min(totalDuration(spec) - 1, st + lead + Math.round((s.durationInFrames - lead) * at));
};

/* -------------------------------------------------------------------- stills */

export type StillsOpts = { film: string; aspect?: Aspect; scenes?: string[]; frames?: number[]; perScene?: number; scale?: number };

/** Stills of the cut, plus one contact sheet that shows them all (labelled with scene id and time). */
export const stills = async (p: Project, o: StillsOpts) => {
  const file = filmPath(p, o.film);
  const film = loadFilm(file);
  const { spec, notes } = await prepare(p, film, o.aspect, { music: false });
  const { serveUrl } = await projectBundle(p);
  const composition = await selectComposition({ serveUrl, id: "LaunchVideo", inputProps: spec, browserExecutable });
  const name = path.basename(file, ".json");
  const dir = path.join(p.out, "stills");
  mkdirSync(dir, { recursive: true });
  const total = totalDuration(spec);
  const picks: { frame: number; label: string }[] = [];
  if (o.frames?.length) o.frames.forEach((f) => picks.push({ frame: Math.max(0, Math.min(total - 1, f)), label: `f${f}` }));
  else {
    const per = Math.max(1, Math.min(3, o.perScene ?? 1));
    spec.scenes.forEach((s, i) => {
      if (o.scenes?.length && !o.scenes.includes(s.id)) return;
      const ats = per === 1 ? [0.62] : per === 2 ? [0.3, 0.8] : [0.2, 0.5, 0.85];
      ats.forEach((a) => picks.push({ frame: settledFrame(spec, i, a), label: s.id }));
    });
  }
  const files: { file: string; frame: number; label: string }[] = [];
  for (const pk of picks) {
    const out = path.join(dir, `${name}-${tag(spec.aspect)}-${String(pk.frame).padStart(4, "0")}.jpg`);
    await renderStill({ serveUrl, composition, frame: pk.frame, output: out, inputProps: spec, browserExecutable, scale: o.scale ?? 0.5, imageFormat: "jpeg", jpegQuality: 85, chromiumOptions: { gl: "swangle" } });
    files.push({ file: out, frame: pk.frame, label: `${pk.label} · ${(pk.frame / 30).toFixed(1)}s` });
  }
  const sheet = path.join(dir, `${name}-${tag(spec.aspect)}-sheet.jpg`);
  await contactSheet(files, sheet, spec.aspect);
  return { spec, files, sheet, notes, seconds: total / 30 };
};

/** Tile stills into one labelled image. */
const contactSheet = (files: { file: string; label: string }[], out: string, aspect: Aspect) => {
  const tall = aspect === "9:16" || aspect === "4:5";
  return makeSheet(files, out, { cols: tall ? 5 : 3, w: tall ? 300 : 560 });
};

/* -------------------------------------------------------------------- render */

export type Output = { aspect: Aspect; video: string; seconds: number; qa?: QaReport; thumbnails: string[] };
export type Job = {
  id: string;
  film: string;
  status: "queued" | "voicing" | "bundling" | "rendering" | "mastering" | "checking" | "done" | "error";
  progress: number;
  step?: string;
  outputs: Output[];
  notes: string[];
  error?: string;
  started: number;
  finished?: number;
};

export type RenderOpts = { film: string; aspects?: Aspect[]; quality?: "draft" | "final" };

const runQa = async (video: string, spec: VideoSpec, stt: boolean): Promise<QaReport | undefined> => {
  writeFileSync(video.replace(/\.mp4$/, ".spec.json"), JSON.stringify(spec, null, 1));
  try {
    const r = await qa(video, spec, { stt });
    writeFileSync(video.replace(/\.mp4$/, ".qa.json"), JSON.stringify(r, null, 2));
    return r;
  } catch (e) {
    log(`QA failed: ${(e as Error).message}`);
    return undefined;
  }
};

export const renderFilm = async (p: Project, o: RenderOpts, job: Job) => {
  const file = filmPath(p, o.film);
  const film = loadFilm(file);
  const name = path.basename(file, ".json");
  const aspects = o.aspects?.length ? o.aspects : [film.aspect ?? templateMeta(film.template)?.aspect ?? "16:9"];
  const draft = o.quality === "draft";
  job.status = "voicing";
  job.step = "Voice-over and music";
  const { spec: base, notes } = await prepare(p, film, aspects[0]);
  job.notes.push(...notes);
  job.status = "bundling";
  job.step = "Building the film with your shots";
  const { serveUrl } = await projectBundle(p, (pct) => (job.progress = (pct / 100) * 0.05));
  const eleven = await elevenAvailable();
  for (const [k, aspect] of aspects.entries()) {
    const spec: VideoSpec = { ...base, aspect };
    const slot = (x: number) => (job.progress = 0.05 + ((k + x) / aspects.length) * 0.95);
    job.status = "rendering";
    job.step = `Rendering ${aspect} (${k + 1}/${aspects.length})`;
    const composition = await selectComposition({ serveUrl, id: "LaunchVideo", inputProps: spec, browserExecutable });
    const suffix = draft ? "-draft" : "";
    const out = path.join(p.out, `${name}-${tag(aspect)}${suffix}.mp4`);
    const raw = out.replace(/\.mp4$/, ".raw.mp4");
    await renderMedia({
      serveUrl, composition, codec: "h264", inputProps: spec, browserExecutable, outputLocation: draft ? out : raw,
      imageFormat: "jpeg", jpegQuality: draft ? 80 : 93, crf: draft ? 26 : 18, audioBitrate: "256k", scale: draft ? 0.5 : 1,
      // grain and glow make CRF alone balloon (150 MB+ for 35 s): cap the peak rate for upload-friendly files
      encodingMaxRate: draft ? "4M" : "12M", encodingBufferSize: draft ? "8M" : "24M",
      concurrency: concurrency(), chromiumOptions: { gl: "swangle" },
      onProgress: ({ progress }) => slot(progress * (draft ? 1 : 0.85)),
    });
    const o2: Output = { aspect, video: out, seconds: totalDuration(spec) / 30, thumbnails: [] };
    if (!draft) {
      job.status = "mastering";
      job.step = `Mastering ${aspect}`;
      await master(raw, out);
      rmSync(raw, { force: true });
      job.status = "checking";
      job.step = `Checking ${aspect} (loudness, black frames, stillness, cuts, reading time, blur, speech)`;
      o2.qa = await runQa(out, spec, eleven);
      // Thumbnails: the hook once its words have landed, and the first product shot mid-move.
      const pick = (types: string[]) => spec.scenes.findIndex((s) => types.includes(s.type));
      for (const [i, label, at] of [[pick(["hook", "title"]), "headline", 0.7], [pick(["ui", "split", "exploded", "page", "clip", "rebuild"]), "product", 0.55]] as const) {
        if (i < 0) continue;
        const t = out.replace(/\.mp4$/, `-${label}.jpg`);
        await renderStill({ serveUrl, composition, frame: settledFrame(spec, i, at), output: t, inputProps: spec, browserExecutable, imageFormat: "jpeg", jpegQuality: 92, chromiumOptions: { gl: "swangle" } });
        o2.thumbnails.push(t);
      }
      slot(1);
    } else writeFileSync(out.replace(/\.mp4$/, ".spec.json"), JSON.stringify(spec, null, 1));
    job.outputs.push(o2);
  }
  return job;
};

/* ---------------------------------------------------------------------- jobs */

const jobs = new Map<string, Job>();
let queue: Promise<unknown> = Promise.resolve();

export const startRender = (p: Project, o: RenderOpts) => {
  const id = Math.random().toString(36).slice(2, 8);
  const job: Job = { id, film: o.film, status: "queued", progress: 0, outputs: [], notes: [], started: Date.now() };
  jobs.set(id, job);
  queue = queue.then(async () => {
    try {
      await renderFilm(p, o, job);
      job.status = "done";
      job.progress = 1;
      job.step = undefined;
    } catch (e) {
      job.status = "error";
      job.error = (e as Error).message;
      log(`render ${id} failed: ${(e as Error).stack}`);
    } finally {
      job.finished = Date.now();
    }
  });
  return job;
};

export const getJob = (id: string) => jobs.get(id);
export const allJobs = () => [...jobs.values()];

/** Wait for a job to finish, up to `seconds`. */
export const waitJob = async (id: string, seconds: number) => {
  const job = jobs.get(id);
  if (!job) return undefined;
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until && !["done", "error"].includes(job.status)) await new Promise((r) => setTimeout(r, 1000));
  return job;
};

export const dims = (a: Aspect) => DIMENSIONS[a];
export { existsSync };
