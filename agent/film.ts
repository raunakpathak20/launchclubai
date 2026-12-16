/**
 * The film file an agent writes (launchcut/launch.json, launchcut/teaser.json), and how it becomes
 * the engine's VideoSpec. The authoring format is small on purpose: everything has a sensible default.
 */
import path from "node:path";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import {
  ASPECTS, CAMERAS, FIELDS, FONTS, ItemSchema, BeatSchema,  MARKS, SCENE_TYPES, TEMPLATES, TRANSITIONS, UI_VARIANTS, VOICES,
  FootageSchema, VideoSpecSchema, totalDuration, type Footage, type Scene, type VideoSpec,
} from "../src/remotion/types";
import { templateMeta } from "../src/remotion/templates/meta";
import { minFrames } from "../src/remotion/vo";
import { shotFiles, type Project } from "./project";
import { readBrand } from "./brandkit";

/** Built-in shots that are generic enough for any product (the others belong to specific brands). */
export const GENERIC_UI = UI_VARIANTS;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a #RRGGBB colour");

export const FilmSceneSchema = z.object({
  id: z.string().optional(),
  type: z.enum(SCENE_TYPES),
  headline: z.string().default(""),
  kicker: z.string().optional(),
  highlight: z.string().optional(),
  vo: z.string().optional(),
  /** Custom shot name (launchcut/shots/<name>.tsx). */
  shot: z.string().optional(),
  /** A built-in generic shot, when there is no custom one. */
  ui: z.enum(UI_VARIANTS).optional(),
  /** Captured footage id (from capture_screens / record_flow). */
  asset: z.string().optional(),
  regions: z.array(z.string()).optional(),
  beats: z.array(BeatSchema.pick({ region: true, vo: true })).optional(),
  click: z.string().optional(),
  clipStart: z.number().optional(),
  clipEnd: z.number().optional(),
  items: z.array(ItemSchema).optional(),
  transition: z.enum(TRANSITIONS).optional(),
  field: z.enum(FIELDS).optional(),
  camera: z.enum(CAMERAS).optional(),
  voice: z.enum(VOICES).optional(),
  /** Minimum length in frames (30 fps). The voice-over can make it longer, never shorter. */
  frames: z.number().int().min(15).max(900).optional(),
});

export const FilmSchema = z.object({
  title: z.string().optional(),
  template: z.enum(TEMPLATES).default("signature"),
  aspect: z.enum(ASPECTS).optional(),
  /** The idea behind the film, chosen from three (see the playbook): what the hook promises and how it pays off. */
  concept: z.object({ idea: z.string(), hook: z.string().optional(), moment: z.string().optional(), payoff: z.string().optional() }).optional(),
  /** Every number, quote or claim the film shows, with where it comes from (a file, a URL, the user). */
  claims: z.array(z.object({ text: z.string(), source: z.string() })).optional(),
  /** Defaults come from launchcut/brand.json (extract_brand): set only what you want to change. */
  brand: z.object({
    name: z.string().optional(),
    tagline: z.string().default(""),
    url: z.string().default(""),
    accent: hex.optional(),
    /** "brand" (default when brand.json has the product's fonts): headlines in the product's own face. "template": the template's face. */
    typeface: z.enum(["brand", "template"]).optional(),
    paper: hex.optional(),
    ink: hex.optional(),
    onAccent: hex.optional(),
    /** "assets/logo.svg" (in launchcut/) — PNG, SVG, JPG or WEBP. */
    logo: z.string().optional(),
    font: z.enum(FONTS).optional(),
    voice: z.enum(VOICES).optional(),
    cta: z.string().default("Try it free"),
    mark: z.enum(MARKS).optional(),
    currency: z.string().optional(),
  }).default({ tagline: "", url: "", cta: "Try it free" }),
  voiceover: z.boolean().default(true),
  /** "auto": an original score in the template's mood (ElevenLabs), else a built-in track. */
  music: z.enum(["auto", "bright", "dark", "none"]).default("auto"),
  sfx: z.boolean().default(true),
  scenes: z.array(FilmSceneSchema).min(2),
});
export type Film = z.infer<typeof FilmSchema>;
export type FilmScene = z.infer<typeof FilmSceneSchema>;

/* ------------------------------------------------------------- footage registry */

const footageFile = (p: Project) => path.join(p.assets, "footage.json");
export const readFootage = (p: Project): Footage[] => {
  const f = footageFile(p);
  if (!existsSync(f)) return [];
  try {
    return z.array(FootageSchema).parse(JSON.parse(readFileSync(f, "utf8")));
  } catch {
    return [];
  }
};
export const saveFootage = (p: Project, items: Footage[]) => {
  const byId = new Map(readFootage(p).map((x) => [x.id, x]));
  for (const it of items) byId.set(it.id, it);
  writeFileSync(footageFile(p), JSON.stringify([...byId.values()], null, 1));
};

/* ------------------------------------------------------------------ normalize */

const DEFAULT_FRAMES: Partial<Record<Scene["type"], number>> = { hook: 75, title: 75, ui: 150, split: 150, exploded: 135, stats: 120, wordmark: 75, end: 120, rebuild: 210 };
const NEXT_TRANSITION: Record<string, Scene["transition"]> = { hook: "push", title: "fade", ui: "push", split: "push", exploded: "zoom", stats: "zoom", end: "fade", wordmark: "fade", page: "push", clip: "push", rebuild: "push" };

type FilmBrand = Film["brand"];
/** The engine's brand: the film's own fields first, then launchcut/brand.json, then sensible defaults. */
export const specBrand = (b: FilmBrand, p: Project, o: { dark: boolean; voice?: string }): VideoSpec["brand"] => {
  const kit = readBrand(p);
  const dark = o.dark;
  const accent = (b.accent ?? kit?.colors.accent ?? "#5B5BF6").toUpperCase();
  const kitDark = kit?.mode === "dark";
  const lum = (h: string) => {
    const n = parseInt(h.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  return {
      name: b.name ?? kit?.name ?? "Your product",
      tagline: b.tagline || kit?.tagline || "",
      url: b.url || kit?.url || "",
      accent,
      // dark templates stay dark; light templates take the product's own background and ink
      paper: b.paper ?? (dark ? (kitDark && kit?.colors.background ? kit.colors.background : "#0A0A0C") : !kitDark && kit?.colors.background ? kit.colors.background : "#FFFFFF"),
      ink: b.ink ?? (dark ? "#F5F5F7" : !kitDark && kit?.colors.ink ? kit.colors.ink : "#0B0B0C"),
      onAccent: b.onAccent ?? kit?.colors.onAccent ?? (lum(accent) > 0.45 ? "#0B0B0C" : "#FFFFFF"),
      font: b.font ?? "Inter Tight",
      fontFiles: kit?.fonts.files.length ? kit.fonts.files.map((f) => ({ family: f.family, src: f.file, weight: f.weight, style: f.style })) : undefined,
      fontDisplay: kit?.fonts.files.some((f) => f.family === kit.fonts.display) ? kit.fonts.display : undefined,
      fontText: kit?.fonts.files.some((f) => f.family === kit.fonts.text) ? kit.fonts.text : undefined,
      typeface: b.typeface ?? "brand",
      voice: (b.voice ?? o.voice ?? "el_eric") as VideoSpec["brand"]["voice"],
      cta: b.cta,
      mark: b.mark ?? "orbit",
      currency: b.currency,
      logoUrl: b.logo ?? kit?.logo,
  } as VideoSpec["brand"];
};

/** Film (authoring) → VideoSpec (engine), before voice and music. */
/** The film as the engine plays it. `info` (from the bundle) gives each custom shot's declared length. */
export const toSpec = (film: Film, p: Project, aspect?: VideoSpec["aspect"], info?: Record<string, { frames?: number }>): VideoSpec => {
  const meta = templateMeta(film.template);
  const footage = readFootage(p);
  const shots = shotFiles(p);
  const used = new Set(film.scenes.map((s) => s.asset).filter(Boolean) as string[]);
  const dark = ["signature", "keynote", "neon", "cinema"].includes(film.template);
  const b = film.brand;
  const scenes: Scene[] = film.scenes.map((s, i) => {
    const prev = film.scenes[i - 1];
    const sc: Scene = {
      id: s.id ?? `s${i + 1}`,
      type: s.type,
      headline: s.headline ?? "",
      kicker: s.kicker,
      highlight: s.highlight,
      vo: s.vo,
      shot: s.shot,
      ui: s.ui,
      asset: s.asset,
      regions: s.regions,
      beats: s.beats,
      click: s.click,
      clipStart: s.clipStart,
      clipEnd: s.clipEnd,
      items: s.items,
      camera: s.camera,
      voice: s.voice,
      field: s.field ?? "paper",
      transition: i === 0 ? "cut" : (s.transition ?? NEXT_TRANSITION[s.type] ?? (prev?.type === "hook" ? "push" : "push")),
      durationInFrames: 90,
    };
    // A clip of the product's recording: default to its best moment.
    if (s.type === "clip" && s.asset && s.clipStart === undefined) {
      const fx = footage.find((x) => x.id === s.asset);
      const m = fx?.moments?.[0];
      if (m) Object.assign(sc, { moment: m.id, clipStart: m.start, clipEnd: m.end });
      else if (fx?.video) Object.assign(sc, { clipStart: 0, clipEnd: Math.min(fx.video.duration, 8) });
    }
    // A custom shot declares how long it needs (defineShot({ frames })).
    const shotFile = s.shot ? shots[s.shot] : undefined;
    const declared = (s.shot ? info?.[s.shot]?.frames : undefined) ?? (shotFile ? Number(readFileSync(shotFile, "utf8").match(/\bframes\s*:\s*(\d+)/)?.[1] ?? 0) : 0);
    sc.durationInFrames = Math.max(s.frames ?? (declared || DEFAULT_FRAMES[s.type] || 90), minFrames(sc));
    return sc;
  });
  return VideoSpecSchema.parse({
    brand: specBrand(b, p, { dark, voice: meta?.voice }),
    aspect: aspect ?? film.aspect ?? meta?.aspect ?? "16:9",
    music: film.music === "auto" ? (dark ? "dark" : "bright") : film.music,
    sfx: film.sfx,
    voiceover: film.voiceover,
    scenes,
    footage: footage.filter((x) => used.has(x.id)),
    template: film.template,
  });
};

/* ----------------------------------------------------------------------- lint */

export type Issue = { level: "error" | "warn"; scene?: string; message: string };

const words = (s?: string) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;

/** Problems an editor would flag before a render: broken references, overlong copy, weak structure. */
export const lint = (film: Film, p: Project): Issue[] => {
  const out: Issue[] = [];
  const shots = shotFiles(p);
  const footage = readFootage(p);
  const sc = film.scenes;
  const id = (s: FilmScene, i: number) => s.id ?? `s${i + 1}`;
  if (!["hook", "title"].includes(sc[0].type)) out.push({ level: "warn", scene: id(sc[0], 0), message: "Open on a hook (or title): the first two seconds decide whether anyone keeps watching." });
  if (sc[sc.length - 1].type !== "end") out.push({ level: "warn", message: "Close on an end card (type: end) with the CTA and URL." });
  if (!sc.some((s) => ["ui", "split", "exploded", "page", "clip", "rebuild"].includes(s.type))) out.push({ level: "error", message: "The film never shows the product. Add ui scenes with custom shots, or page/clip scenes from captures." });
  const kit = readBrand(p);
  if (!kit) out.push({ level: "warn", message: "No launchcut/brand.json yet. Run extract_brand so the film uses the product's own colours, fonts and logo." });
  if (!film.brand.name && !kit?.name) out.push({ level: "error", message: "brand.name is missing (and brand.json has none)." });
  if (!film.brand.accent && !kit?.colors.accent) out.push({ level: "warn", message: "No accent colour (brand.accent or brand.json): a default violet stands in." });
  if (!film.brand.url && !kit?.url) out.push({ level: "warn", message: "brand.url is empty: the end card needs the URL." });
  // every number on screen or in the VO should be backed by a claim with a source
  const claimText = (film.claims ?? []).map((c) => c.text.toLowerCase().replace(/(\d)[,\s](?=\d{3}\b)/g, "$1")).join(" | ");
  const figures = (t?: string) => (t ?? "").match(/[$₹€£]?\d[\d,.]*\s?(%|x|k|m|\+|s\b|ms\b|min|hrs?|hours?|minutes?|seconds?|users|customers|teams)?/gi) ?? [];
  sc.forEach((s, i) => {
    const texts = [s.headline, s.vo, ...(s.items ?? []).flatMap((it) => [it.value, it.title])];
    for (const fig of texts.flatMap(figures)) {
      const n = fig.replace(/[^\d.]/g, "");
      if (!n || (Number(n) < 10 && !/[%x+]/.test(fig))) continue;
      if (!claimText.includes(n)) out.push({ level: "warn", scene: id(s, i), message: `"${fig.trim()}" has no source. Add it to "claims" with where it comes from, or cut it (only true numbers on screen).` });
    }
  });
  if (!film.concept) out.push({ level: "warn", message: 'No "concept". Write three one-line concepts (hook, moment, payoff), score them, and keep the best as concept.idea.' });
  if (film.brand.logo && !existsSync(path.join(p.dir, film.brand.logo))) out.push({ level: "error", message: `brand.logo "${film.brand.logo}" not found in launchcut/ (put it in launchcut/assets/).` });
  sc.forEach((s, i) => {
    const sid = id(s, i);
    if (s.shot && !shots[s.shot]) out.push({ level: "error", scene: sid, message: `Shot "${s.shot}" not found. Create launchcut/shots/${s.shot}.tsx (new_shot scaffolds one). Shots found: ${Object.keys(shots).join(", ") || "none"}.` });
    if (s.ui && !GENERIC_UI.includes(s.ui as never)) out.push({ level: "error", scene: sid, message: `Built-in shot "${s.ui}" belongs to another product. Write a custom shot of this product instead.` });
    if (["ui", "split", "exploded"].includes(s.type) && !s.shot && !s.ui) out.push({ level: "error", scene: sid, message: `A ${s.type} scene needs a shot (custom) or ui (built-in).` });
    if (s.ui && !s.shot) out.push({ level: "warn", scene: sid, message: `"${s.ui}" is a generic placeholder UI, not this product. A custom shot of the real UI makes a far better film.` });
    if (["page", "clip", "rebuild"].includes(s.type)) {
      const fx = footage.find((x) => x.id === s.asset);
      if (!s.asset || !fx) out.push({ level: "error", scene: sid, message: `${s.type} scene needs asset = a footage id from capture_screens/record_flow (have: ${footage.map((x) => x.id).join(", ") || "none"}).` });
      else if (s.type === "page") {
        const ids = new Set((fx.desktop?.regions ?? []).map((r) => r.id));
        const bad = [...(s.regions ?? []), ...(s.beats ?? []).map((b) => b.region), ...(s.click ? [s.click] : [])].filter((r) => !ids.has(r));
        if (bad.length) out.push({ level: "error", scene: sid, message: `Unknown region(s) ${bad.join(", ")} on ${s.asset}.` });
        if (!s.regions?.length && !s.beats?.length) out.push({ level: "warn", scene: sid, message: "A page scene with no regions just scrolls; list 2-3 regions (or beats) for the camera to visit." });
      } else if (s.type === "clip" && !fx.video) out.push({ level: "error", scene: sid, message: `${s.asset} is not a recording.` });
    }
    const hw = words(s.headline.replace(/\n/g, " "));
    const cap = s.type === "hook" ? 7 : s.type === "end" ? 6 : 9;
    if (hw > cap) out.push({ level: "warn", scene: sid, message: `Headline is ${hw} words; keep it under ${cap}. On-screen text is read in a glance.` });
    if (s.highlight && !s.headline.includes(s.highlight)) out.push({ level: "warn", scene: sid, message: `highlight "${s.highlight}" is not in the headline.` });
    if (film.voiceover && s.vo && words(s.vo) > 26) out.push({ level: "warn", scene: sid, message: `VO line is ${words(s.vo)} words. One idea per scene, 6-20 words.` });
    if (/lorem|ipsum|todo|tbd|placeholder|\bacme\b|john doe|foo bar/i.test(`${s.headline} ${s.vo ?? ""} ${(s.items ?? []).map((x) => `${x.title} ${x.value ?? ""}`).join(" ")}`))
      out.push({ level: "warn", scene: sid, message: "Placeholder-looking copy. Use the product's real words." });
    if (s.type === "stats" && (s.items ?? []).length < 2) out.push({ level: "warn", scene: sid, message: "Stats need 2-3 items, each a real number from the product (value) with a short label (title)." });
    if (s.type === "split" && (s.items ?? []).length < 2) out.push({ level: "warn", scene: sid, message: "Split scenes read best with 3 short items." });
  });
  if (film.voiceover) {
    const silent = sc.filter((s) => !s.vo?.trim() && !s.beats?.length && s.type !== "wordmark").length;
    if (silent > sc.length / 2) out.push({ level: "warn", message: "Most scenes have no VO line. Narrate the film, or set voiceover: false for a music-led cut." });
  }
  const tr = sc.slice(1).map((s) => s.transition).filter(Boolean);
  if (tr.length > 4 && new Set(tr).size === 1) out.push({ level: "warn", message: "Every cut uses the same transition. Mix push / zoom / fade (cut on beats for energy)." });
  return out;
};

/** Read, parse and default a film file. Throws a readable error. */
export const loadFilm = (file: string): Film => {
  if (!existsSync(file)) throw new Error(`Film not found: ${file}`);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`${path.basename(file)} is not valid JSON: ${(e as Error).message}`);
  }
  const r = FilmSchema.safeParse(raw);
  if (!r.success) throw new Error(`${path.basename(file)}: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  return r.data;
};

export const seconds = (spec: VideoSpec) => totalDuration(spec) / 30;
