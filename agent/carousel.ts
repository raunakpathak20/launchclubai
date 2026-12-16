/**
 * Carousels (launchcut/carousel.json): LinkedIn document posts (PDF) and Instagram carousels (PNG),
 * from the same brand, shots and captures as the films.
 */
import path from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { renderStill, selectComposition } from "@remotion/renderer";
import { PDFDocument } from "pdf-lib";
import { browserExecutable } from "../server/remotion";
import { CAROUSEL_STYLES, CarouselSpecSchema, SLIDE_STRIDE, SLIDE_TYPES, SlideItemSchema, type CarouselSpec } from "../src/remotion/carousel/spec";
import { FilmSchema, readFootage, specBrand, type Issue } from "./film";
import { readBrand } from "./brandkit";
import { projectBundle } from "./bundle";
import { serveFor } from "./serve";
import { shotFiles, type Project } from "./project";
import { contactSheet } from "./sheet";

export const CarouselFileSchema = z.object({
  title: z.string().optional(),
  /** 4:5 (1080x1350, the default: most of the feed) or 1:1 (1080x1080). */
  size: z.enum(["4:5", "1:1"]).default("4:5"),
  /** clean: the product's light paper. bold: cover and last slide on the accent colour. dark: night mode with glow. */
  style: z.enum(CAROUSEL_STYLES).default("clean"),
  rail: z.boolean().default(true),
  brand: FilmSchema.shape.brand,
  claims: FilmSchema.shape.claims,
  slides: z
    .array(
      z.object({
        type: z.enum(SLIDE_TYPES),
        kicker: z.string().optional(),
        headline: z.string().default(""),
        highlight: z.string().optional(),
        body: z.string().optional(),
        shot: z.string().optional(),
        asset: z.string().optional(),
        region: z.string().optional(),
        image: z.string().optional(),
        view: z.enum(["window", "detail"]).optional(),
        frame: z.number().int().optional(),
        focus: z.number().int().optional(),
        items: z.array(SlideItemSchema).optional(),
        before: z.array(z.string()).optional(),
        after: z.array(z.string()).optional(),
        author: z.string().optional(),
      }),
    )
    .min(1),
});
export type CarouselFile = z.infer<typeof CarouselFileSchema>;

export const loadCarousel = (file: string) => {
  if (!existsSync(file)) throw new Error(`${file} not found`);
  const r = CarouselFileSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!r.success) throw new Error(`${path.basename(file)} is invalid:\n${r.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n")}`);
  return r.data;
};

export const toCarouselSpec = (c: CarouselFile, p: Project): CarouselSpec => {
  const footage = readFootage(p);
  const used = new Set(c.slides.map((s) => s.asset).filter(Boolean));
  return CarouselSpecSchema.parse({
    brand: specBrand(c.brand, p, { dark: c.style === "dark" }),
    size: c.size,
    style: c.style,
    rail: c.rail,
    slides: c.slides,
    footage: footage.filter((f) => used.has(f.id)),
  });
};

const words = (s?: string) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;

/** What a social editor would flag before posting. */
export const lintCarousel = (c: CarouselFile, p: Project): Issue[] => {
  const out: Issue[] = [];
  const shots = shotFiles(p);
  const footage = readFootage(p);
  const sl = c.slides;
  const id = (i: number) => `slide ${i + 1}`;
  if (!readBrand(p)) out.push({ level: "warn", message: "No launchcut/brand.json yet: run extract_brand so the slides use the product's own colours, fonts and logo." });
  if (sl.length < 5 || sl.length > 12) out.push({ level: "warn", message: `${sl.length} slides. 5-12 keep people swiping: about 6 for one sharp point, 8-10 for a walkthrough.` });
  if (sl[0].type !== "cover") out.push({ level: "warn", scene: id(0), message: "Start with a cover slide: it is the thumbnail and the hook." });
  if (sl[sl.length - 1].type !== "cta") out.push({ level: "warn", message: "End with a cta slide (what to do next, and the URL)." });
  if (words(sl[0].headline) > 10) out.push({ level: "warn", scene: id(0), message: `Cover headline is ${words(sl[0].headline)} words. Keep it under 10, readable as a thumbnail.` });
  if (!sl.some((s) => s.shot || s.asset || s.image)) out.push({ level: "warn", message: "No slide shows the product. Add shot/asset to the cover and feature slides." });
  const claimText = (c.claims ?? []).map((x) => x.text.toLowerCase().replace(/(\d)[,\s](?=\d{3}\b)/g, "$1")).join(" | ");
  sl.forEach((s, i) => {
    if (s.type !== "cover" && words(s.headline) > 12) out.push({ level: "warn", scene: id(i), message: `Headline is ${words(s.headline)} words: one idea per slide, 12 words at most.` });
    if (words(s.body) > 32) out.push({ level: "warn", scene: id(i), message: `Body is ${words(s.body)} words: cut to 32 or fewer (it is read on a phone).` });
    if (s.shot && !shots[s.shot]) out.push({ level: "error", scene: id(i), message: `Shot "${s.shot}" not found in launchcut/shots/.` });
    if (s.asset && !footage.some((f) => f.id === s.asset)) out.push({ level: "error", scene: id(i), message: `Capture "${s.asset}" not found (capture_screens / record_flow first).` });
    if (s.image && !existsSync(path.join(p.dir, s.image))) out.push({ level: "error", scene: id(i), message: `Image "${s.image}" not found in launchcut/.` });
    if (s.region && s.asset && !footage.find((f) => f.id === s.asset)?.desktop?.regions.some((r) => r.id === s.region)) out.push({ level: "error", scene: id(i), message: `Region "${s.region}" is not in capture "${s.asset}".` });
    if ((s.type === "steps" || s.type === "list") && !(s.items?.length ?? 0)) out.push({ level: "error", scene: id(i), message: `${s.type} needs items.` });
    if (s.type === "steps" && (s.items?.length ?? 0) > 4) out.push({ level: "warn", scene: id(i), message: "Steps show at most 4 items." });
    if (s.type === "compare" && (!s.before?.length || !s.after?.length)) out.push({ level: "error", scene: id(i), message: "compare needs before and after lists." });
    if (s.type === "stat" && !s.items?.[0]?.value) out.push({ level: "error", scene: id(i), message: 'stat needs items: [{ "value": "…", "title": "…" }].' });
    if (s.type === "quote" && !s.author) out.push({ level: "warn", scene: id(i), message: "A quote needs a real, named author (and their permission)." });
    const texts = [s.headline, s.body, ...(s.items ?? []).flatMap((it) => [it.value, it.title, it.body])];
    for (const fig of texts.flatMap((t) => (t ?? "").match(/[$₹€£]?\d[\d,.]*\s?(%|x|k|m|\+)?/gi) ?? [])) {
      const n = fig.replace(/[^\d.]/g, "");
      if (!n || (Number(n) < 10 && !/[%x+]/.test(fig))) continue;
      if (!claimText.includes(n)) out.push({ level: "warn", scene: id(i), message: `"${fig.trim()}" has no source: add it to "claims" or cut it.` });
    }
  });
  return out;
};

/** Render every slide to PNG, plus one PDF (LinkedIn document post) and a contact sheet to review. */
export const renderCarousel = async (p: Project, file: string, o: { size?: "4:5" | "1:1"; slides?: number[]; pdf?: boolean } = {}) => {
  const c = loadCarousel(file);
  if (o.size) c.size = o.size;
  const { serveUrl } = await projectBundle(p);
  const spec: CarouselSpec = { ...toCarouselSpec(c, p), serve: await serveFor(p.dir) };
  const composition = await selectComposition({ serveUrl, id: "Carousel", inputProps: spec, browserExecutable });
  const name = path.basename(file, ".json");
  const dir = path.join(p.out, `${name}-${c.size.replace(":", "x")}`);
  mkdirSync(dir, { recursive: true });
  const pick = o.slides?.length ? o.slides.map((n) => n - 1).filter((i) => i >= 0 && i < c.slides.length) : c.slides.map((_, i) => i);
  const files: { file: string; label: string }[] = [];
  for (const i of pick) {
    const out = path.join(dir, `${String(i + 1).padStart(2, "0")}-${c.slides[i].type}.png`);
    await renderStill({ serveUrl, composition, frame: i * SLIDE_STRIDE, output: out, inputProps: spec, browserExecutable, imageFormat: "png", chromiumOptions: { gl: "swangle" } });
    files.push({ file: out, label: `${i + 1} · ${c.slides[i].type}` });
  }
  let pdf: string | undefined;
  if (o.pdf !== false && pick.length === c.slides.length) {
    const doc = await PDFDocument.create();
    doc.setTitle(c.title ?? `${spec.brand.name} carousel`);
    doc.setAuthor(spec.brand.name);
    for (const f of files) {
      const img = await doc.embedPng(readFileSync(f.file));
      const page = doc.addPage([img.width, img.height]);
      page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
    }
    pdf = path.join(dir, `${name}.pdf`);
    writeFileSync(pdf, await doc.save());
  }
  const sheet = await contactSheet(files, path.join(dir, "sheet.jpg"), { cols: Math.min(5, files.length), w: 320 });
  return { dir, files: files.map((f) => f.file), pdf, sheet, size: c.size, count: c.slides.length };
};
