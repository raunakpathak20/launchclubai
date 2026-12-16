/** The design-system file (launchcut/brand.json) that extract_brand writes and films and carousels read. */
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import type { Project } from "./project";

export type FontFile = { family: string; file: string; weight?: string; style?: string };
export type BrandKit = {
  name?: string;
  tagline?: string;
  url?: string;
  mode: "light" | "dark";
  colors: { accent?: string; accent2?: string; background?: string; surface?: string; ink?: string; muted?: string; border?: string; onAccent?: string; palette: string[] };
  fonts: { display?: string; text?: string; mono?: string; files: FontFile[] };
  radius?: number;
  logo?: string;
  evidence: string[];
  sources: { code: boolean; live?: string };
};

export const readBrand = (p: Project): BrandKit | undefined => {
  const f = path.join(p.dir, "brand.json");
  try {
    return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as BrandKit) : undefined;
  } catch {
    return undefined;
  }
};
