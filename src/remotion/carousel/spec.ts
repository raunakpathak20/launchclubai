import { z } from "zod";
import { BrandSchema, FootageSchema } from "../types";

export const CAROUSEL_SIZES = { "4:5": { width: 1080, height: 1350 }, "1:1": { width: 1080, height: 1080 } } as const;
export const SLIDE_TYPES = ["cover", "statement", "feature", "steps", "stat", "compare", "list", "quote", "cta"] as const;
export const CAROUSEL_STYLES = ["clean", "bold", "dark"] as const;
/** Frames per slide: slide i is the still at frame i * SLIDE_STRIDE. Remotion clamps every frame to the
 *  composition length, so each slide needs room for its product shot to play to its payoff frame. */
export const SLIDE_STRIDE = 1000;

export const SlideItemSchema = z.object({ title: z.string(), body: z.string().optional(), value: z.string().optional() });

export const SlideSchema = z.object({
  type: z.enum(SLIDE_TYPES),
  kicker: z.string().optional(),
  headline: z.string().default(""),
  /** Word or phrase of the headline set in the accent colour. */
  highlight: z.string().optional(),
  body: z.string().optional(),
  /** Visual: a custom shot (frozen on its payoff frame), a captured page, or an image. */
  shot: z.string().optional(),
  asset: z.string().optional(),
  /** page capture: crop to this region id. */
  region: z.string().optional(),
  image: z.string().optional(),
  /** Shot view: the whole window (default) or a close-up on one of its focus points. */
  view: z.enum(["window", "detail"]).optional(),
  /** Shot: which frame to freeze (default: the last frame, where the payoff holds); detail: which focus point (0-based). */
  frame: z.number().int().optional(),
  focus: z.number().int().optional(),
  items: z.array(SlideItemSchema).optional(),
  /** compare: the old way and the new way. */
  before: z.array(z.string()).optional(),
  after: z.array(z.string()).optional(),
  author: z.string().optional(),
});

export const CarouselSpecSchema = z.object({
  brand: BrandSchema,
  size: z.enum(["4:5", "1:1"]),
  style: z.enum(CAROUSEL_STYLES),
  /** A thin accent line that runs across every slide, so the set reads as one panorama when swiped. */
  rail: z.boolean(),
  slides: z.array(SlideSchema).min(1),
  footage: z.array(FootageSchema).optional(),
  serve: z.object({ cache: z.string().optional(), project: z.string().optional() }).optional(),
});

export type CarouselSpec = z.infer<typeof CarouselSpecSchema>;
export type Slide = z.infer<typeof SlideSchema>;
