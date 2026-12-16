/**
 * Smart footage cleaner for uploaded demo videos.
 *
 * 1. Letterbox / pillarbox bars are found with ffmpeg cropdetect (no AI needed).
 * 2. A vision model reads the video's timeline sheets and lists what a launch film must never show:
 *    title and chapter cards, mascots or presenters filling the frame, burned-in subtitles, text in
 *    another language than the film, OS popups, transitions. It also says whether subtitles or banners
 *    sit in a band at the top or bottom of the frame, which is then cropped off.
 * The result goes on the footage: `video.clean` (the crop) and `avoid` (time ranges). The planner is told
 * about both, and planned clips are moved out of avoided stretches (see fitClip).
 */
import Anthropic from "@anthropic-ai/sdk";
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import type { Footage } from "../src/remotion/types";

const run = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, "..");

type Rect = { x: number; y: number; w: number; h: number };
export type Avoid = { start: number; end: number; reason: string };

/** The most common cropdetect rectangle, sampled once a second. */
export const detectBars = async (clip: string, width: number, height: number): Promise<Rect> => {
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-i", clip, "-vf", "fps=1,cropdetect=limit=0.09:round=2:reset=1", "-f", "null", "-"], { maxBuffer: 1 << 26 });
  const counts = new Map<string, number>();
  for (const m of stderr.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)) counts.set(m.slice(1).join(","), (counts.get(m.slice(1).join(",")) ?? 0) + 1);
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!best) return { x: 0, y: 0, w: width, h: height };
  const [w, h, x, y] = best.split(",").map(Number);
  // Ignore tiny trims (compression noise at the edge) and implausible crops (a dark UI read as "bars").
  if (w * h < width * height * 0.35 || (width - w < 8 && height - h < 8)) return { x: 0, y: 0, w: width, h: height };
  return { x, y, w, h };
};

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["avoid", "cropTop", "cropBottom", "language"],
  properties: {
    avoid: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["start", "end", "reason"],
        properties: { start: { type: "number" }, end: { type: "number" }, reason: { type: "string" } },
      },
    },
    cropTop: { type: "number", description: "Fraction of frame height (0-0.3) to cut from the top to remove a banner or heading strip that is not product UI; 0 if none" },
    cropBottom: { type: "number", description: "Fraction of frame height (0-0.3) to cut from the bottom to remove burned-in subtitles or a caption bar; 0 if none" },
    language: { type: "string", description: "Language of any on-screen captions, or 'none'" },
  },
};

const PROMPT = (filmLanguage: string, step: number) => `These sheets are frames from a product demo video, one every ${step} s, with the time printed under each frame.
A ${filmLanguage} launch film will reuse short windows of it to show the product working. List the stretches it must NEVER use:
- title, intro, outro or chapter cards and motion-graphics text slides
- a mascot, avatar or presenter filling most of the frame
- frames where burned-in subtitles or captions in a language other than ${filmLanguage} cover product UI (if the captions sit in a strip that can be cropped off, report that strip with cropTop/cropBottom instead of avoiding the time)
- headings or overlays in a language other than ${filmLanguage}
- OS popups, permission dialogs, loading or blank screens, and transitions between scenes
Times are in seconds. Pad each stretch by half a frame step on both sides. Merge neighbouring stretches. Keep every stretch where the product UI is clearly on screen and readable.`;

/** Ask a vision model where the bad stretches and caption strips are. Claude when a key is set, else Gemini, else nothing. */
export const reviewVideo = async (f: Footage, filmLanguage = "English"): Promise<{ avoid: Avoid[]; cropTop: number; cropBottom: number } | null> => {
  if (!f.timeline?.sheets.length) return null;
  const images = f.timeline.sheets.map((s) => path.join(ROOT, "public", s)).filter(existsSync);
  const text = PROMPT(filmLanguage, f.timeline.step);
  let out: string | undefined;
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) {
    const client = new Anthropic();
    const r = await client.messages.create({
      model: process.env.LAUNCHCUT_MODEL ?? "claude-opus-5-5",
      max_tokens: 8000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      messages: [{ role: "user", content: [...images.map((p) => ({ type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data: readFileSync(p).toString("base64") } })), { type: "text" as const, text }] }],
    } as unknown as Anthropic.Messages.MessageCreateParamsNonStreaming);
    const t = r.content.find((b) => b.type === "text");
    out = t && t.type === "text" ? t.text : undefined;
  } else if (process.env.GEMINI_API_KEY) {
    const model = process.env.LAUNCHCUT_MODEL?.startsWith("gemini") ? process.env.LAUNCHCUT_MODEL : "gemini-4-neon";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [...images.map((p) => ({ inline_data: { mime_type: "image/jpeg", data: readFileSync(p).toString("base64") } })), { text }] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema },
      }),
    });
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    out = j.candidates?.[0]?.content?.parts?.filter((p) => !p.thought && p.text).map((p) => p.text).join("");
  } else return null;
  if (!out) return null;
  const r = JSON.parse(out) as { avoid: Avoid[]; cropTop: number; cropBottom: number };
  const clamp = (n: number) => Math.min(0.3, Math.max(0, Number(n) || 0));
  return { avoid: r.avoid.filter((a) => a.end > a.start).sort((a, b) => a.start - b.start), cropTop: clamp(r.cropTop), cropBottom: clamp(r.cropBottom) };
};

/** Bars + AI review → footage with `video.clean` and `avoid` filled in. Never throws: a failed review keeps the footage as is. */
export const cleanVideo = async (f: Footage, filmLanguage?: string): Promise<Footage> => {
  const v = f.video;
  if (!v) return f;
  const clip = path.join(ROOT, "public", v.src);
  let rect = await detectBars(clip, v.width, v.height).catch(() => ({ x: 0, y: 0, w: v.width, h: v.height }));
  const review = await reviewVideo(f, filmLanguage).catch((e) => (console.error("Footage review failed:", e), null));
  if (review && (review.cropTop || review.cropBottom)) {
    const top = Math.round(review.cropTop * v.height), bottom = Math.round(review.cropBottom * v.height);
    const y = Math.max(rect.y, top), y2 = Math.min(rect.y + rect.h, v.height - bottom);
    if (y2 - y > rect.h * 0.5) rect = { ...rect, y: y + (y % 2), h: (y2 - y) - ((y2 - y) % 2) };
  }
  const full = rect.x === 0 && rect.y === 0 && rect.w === v.width && rect.h === v.height;
  return { ...f, video: { ...v, clean: full ? undefined : rect }, avoid: review?.avoid.length ? review.avoid : f.avoid };
};

/**
 * Move a planned clip window out of avoided stretches: keep it if clean, else take the longest clean
 * part of it (at least `min` s), else the nearest clean window of the same length.
 */
export const fitClip = (start: number, end: number, avoid: Avoid[] | undefined, duration: number, min = 2.5): [number, number] => {
  if (!avoid?.length) return [start, end];
  const bad = (a: number, b: number) => avoid.some((x) => a < x.end && b > x.start);
  if (!bad(start, end)) return [start, end];
  // Clean gaps inside [0, duration].
  const gaps: [number, number][] = [];
  let t = 0;
  for (const x of avoid) {
    if (x.start > t) gaps.push([t, x.start]);
    t = Math.max(t, x.end);
  }
  if (t < duration) gaps.push([t, duration]);
  const len = end - start;
  const inside = gaps.map(([a, b]) => [Math.max(a, start), Math.min(b, end)] as [number, number]).filter(([a, b]) => b - a >= min).sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
  if (inside.length) return inside[0];
  const fits = gaps.filter(([a, b]) => b - a >= Math.min(len, min)).map(([a, b]) => {
    const s = Math.min(Math.max(start, a), b - Math.min(len, b - a));
    return [s, s + Math.min(len, b - a)] as [number, number];
  });
  fits.sort((p, q) => Math.abs(p[0] - start) - Math.abs(q[0] - start));
  return fits[0] ?? [start, end];
};
