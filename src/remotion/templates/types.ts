import type React from "react";
import type { Brand, Scene, TransitionType, VideoSpec } from "../types";
import type { FieldColors } from "../theme";
import type { TStyle } from "./transitions";

/** One launch-film template: a complete visual and editing language. */
export type TemplateDef = {
  id: string;
  /** Font stacks; the first family of each is preloaded. */
  fonts: { display: string; text: string; mono?: string };
  /** The brand re-coloured for this look (paper decides whether product UIs render light or dark). */
  palette: (b: Brand) => Brand;
  /** Field colours for product scenes. */
  productField: (b: Brand, scene: Scene, index: number) => FieldColors;
  Hook: React.FC<{ scene: Scene }>;
  Title: React.FC<{ scene: Scene }>;
  Stats: React.FC<{ scene: Scene }>;
  End: React.FC<{ scene: Scene }>;
  Wordmark: React.FC<{ scene: Scene }>;
  Split: React.FC<{ scene: Scene }>;
  /** Backdrop + framing around product shots (ui, exploded, page, clip, rebuild). */
  Product: React.FC<{ scene: Scene; children: React.ReactNode }>;
  /** Colour under a scene (default: the palette's paper). Must match the scene's own background. */
  backdrop?: (b: Brand, scene: Scene, index: number, spec: VideoSpec) => string;
  /** Persistent layer over the whole film (grain, letterbox, captions, page furniture). */
  Overlay?: React.FC;
  transitions: Record<Exclude<TransitionType, "cut">, TStyle>;
  /** Colours used by transitions (dip colour, flash/blocks colours). */
  transitionColors: (b: Brand) => [string, string];
};
