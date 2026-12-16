/**
 * A product's LaunchCut folder lives in its own repo:
 *
 *   launchcut/
 *     launch.json      the full launch film (narrated, 45-90 s)
 *     teaser.json      the short cut (15-25 s)
 *     shots/*.tsx      custom animated shots of the product's UI
 *     assets/          captures, recordings, logo, images (referenced as "assets/...")
 *     brand.json       the design system (extract_brand)
 *     carousel.json    the carousel
 *     out/             renders, stills, QA reports (git-ignored)
 */
import os from "node:os";
import path from "node:path";
import { accessSync, constants, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";

/** Where LaunchCut is installed (a clone, a global npm install or an npx cache). Read-only use. */
export const ROOT = path.resolve(import.meta.dirname, "..");
/** LaunchCut's dependencies: its own node_modules, or the folder it was hoisted into (npx). */
export const NM = existsSync(path.join(ROOT, "node_modules", "remotion")) ? path.join(ROOT, "node_modules") : path.dirname(ROOT);

const writable = (dir: string) => {
  try {
    accessSync(dir, constants.W_OK);
    return true;
  } catch {
    return false;
  }
};
/** Where LaunchCut writes: LAUNCHCUT_HOME, else the install folder if it is writable, else ~/.launchcut. */
export const DATA = process.env.LAUNCHCUT_HOME ? path.resolve(process.env.LAUNCHCUT_HOME) : writable(ROOT) ? ROOT : path.join(os.homedir(), ".launchcut");
export const CACHE = path.join(DATA, ".cache");
/** Generated voice, music and footage land here (and are served to the renderer as vo/..., music/...). */
export const GEN = path.join(DATA, "public");

export type Project = { root: string; dir: string; shots: string; assets: string; out: string };

export const project = (root?: string): Project => {
  const r = path.resolve(root || process.env.LAUNCHCUT_PROJECT || process.cwd());
  if (!existsSync(r) || !statSync(r).isDirectory()) throw new Error(`Project folder not found: ${r}`);
  const dir = path.join(r, "launchcut");
  const p = { root: r, dir, shots: path.join(dir, "shots"), assets: path.join(dir, "assets"), out: path.join(dir, "out") };
  for (const d of [p.dir, p.shots, p.assets, p.out]) mkdirSync(d, { recursive: true });
  // renders and stills stay out of the product's git history
  const ignore = path.join(dir, ".gitignore");
  if (!existsSync(ignore)) writeFileSync(ignore, "out/\n");
  return p;
};

/** Custom shot files: name (file name without extension) → absolute path. */
export const shotFiles = (p: Project) => {
  const out: Record<string, string> = {};
  if (!existsSync(p.shots)) return out;
  for (const f of readdirSync(p.shots).sort()) {
    // Files starting with "_" are shared helpers, not shots.
    const m = f.match(/^([A-Za-z0-9][A-Za-z0-9_-]*)\.(tsx|jsx|ts|js)$/);
    if (m) out[m[1]] = path.join(p.shots, f);
  }
  return out;
};

/** Resolve a film path given relative to the project (or to its launchcut/ folder). */
export const filmPath = (p: Project, file: string) => {
  if (path.isAbsolute(file)) return file;
  const a = path.join(p.root, file);
  if (existsSync(a)) return a;
  return path.join(p.dir, file);
};
