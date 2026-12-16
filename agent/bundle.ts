/**
 * Bundle the film engine together with a product's custom shots (launchcut/shots/*.tsx).
 * The entry is generated per project; bundles are cached by the content of the shots.
 * Shot files import `launchcut/kit`, `react` and `remotion`, always resolved to LaunchCut's own copies
 * (so a product on another React version still works).
 */
import path from "node:path";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { selectComposition } from "@remotion/renderer";
import { browserExecutable } from "../server/remotion";
import { CACHE, ROOT, shotFiles, type Project } from "./project";

const NM = path.join(ROOT, "node_modules");

/** The static files the engine needs at render time (sound effects, textures), copied once. */
const publicDir = () => {
  const dir = path.join(CACHE, "public");
  for (const d of ["sfx", "tpl"]) {
    const from = path.join(ROOT, "public", d);
    if (existsSync(from) && !existsSync(path.join(dir, d))) cpSync(from, path.join(dir, d), { recursive: true });
  }
  return dir;
};

const ident = (name: string) => `shot_${name.replace(/[^A-Za-z0-9_]/g, "_")}`;

const builds = new Map<string, Promise<string>>();

/** Hash of everything that changes the bundle: the shots (and the files next to them) and the engine version. */
const fingerprint = (p: Project) => {
  const h = createHash("sha1");
  h.update(readFileSync(path.join(ROOT, "package.json")));
  const walk = (d: string) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(d, f.name);
      if (f.isDirectory()) walk(full);
      else if (/\.(tsx?|jsx?|css|json|svg)$/.test(f.name)) h.update(full).update(readFileSync(full));
    }
  };
  walk(p.shots);
  // Engine changes (during development of LaunchCut itself) also invalidate.
  walk(path.join(ROOT, "src/remotion"));
  return h.digest("hex").slice(0, 12);
};

export type ShotMeta = { frames?: number; stage: { w: number; h: number }; phone: boolean; focus: number };
export type BundleResult = { serveUrl: string; shots: string[]; info: Record<string, ShotMeta> };

/** Read the registered shots' declared lengths and stages from inside the bundle (cached next to it). */
const shotMeta = async (serveUrl: string): Promise<Record<string, ShotMeta>> => {
  const f = path.join(serveUrl, "shots.json");
  if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  const c = await selectComposition({ serveUrl, id: "ShotInfo", inputProps: {}, browserExecutable });
  const info = (c.props as { shots: Record<string, ShotMeta> }).shots ?? {};
  writeFileSync(f, JSON.stringify(info));
  return info;
};

/** Build (or reuse) the bundle for this project. Webpack errors are thrown with the file and line. */
export const projectBundle = async (p: Project, onProgress?: (pct: number) => void): Promise<BundleResult> => {
  const shots = shotFiles(p);
  const key = fingerprint(p);
  const out = path.join(CACHE, "bundles", key);
  const names = Object.keys(shots);
  if (existsSync(path.join(out, "index.html"))) return { serveUrl: out, shots: names, info: await shotMeta(out) };
  let job = builds.get(key);
  if (!job) {
    job = (async () => {
      const entryDir = path.join(CACHE, "entries", key);
      mkdirSync(entryDir, { recursive: true });
      const entry = path.join(entryDir, "index.tsx");
      const lines = [
        `import { registerShots } from ${JSON.stringify(path.join(ROOT, "src/remotion/shots"))};`,
        ...names.map((n) => `import ${ident(n)} from ${JSON.stringify(shots[n].replace(/\.(tsx|ts|jsx|js)$/, ""))};`),
        `import { registerRoot } from "remotion";`,
        `import { RemotionRoot } from ${JSON.stringify(path.join(ROOT, "src/remotion/Root"))};`,
        `registerShots({ ${names.map((n) => `${JSON.stringify(n)}: ${ident(n)}`).join(", ")} });`,
        `registerRoot(RemotionRoot);`,
      ];
      writeFileSync(entry, lines.join("\n") + "\n");
      const tmp = `${out}.tmp`;
      rmSync(tmp, { recursive: true, force: true });
      await bundle({
        entryPoint: entry,
        outDir: tmp,
        publicDir: publicDir(),
        rootDir: ROOT,
        onProgress,
        webpackOverride: (c) => ({
          ...c,
          resolve: {
            ...c.resolve,
            alias: {
              ...(c.resolve?.alias as Record<string, string>),
              "launchcut/kit": path.join(ROOT, "src/remotion/kit/index.tsx"),
              react: path.join(NM, "react"),
              "react-dom": path.join(NM, "react-dom"),
              remotion: path.join(NM, "remotion"),
            },
            modules: [NM, "node_modules"],
          },
        }),
      });
      rmSync(out, { recursive: true, force: true });
      cpSync(tmp, out, { recursive: true });
      rmSync(tmp, { recursive: true, force: true });
      return out;
    })().finally(() => builds.delete(key));
    builds.set(key, job);
  }
  const serveUrl = await job;
  return { serveUrl, shots: names, info: await shotMeta(serveUrl) };
};

/** Old bundles are big (they hold the public folder): keep the newest few. */
export const pruneBundles = (keep = 4) => {
  const dir = path.join(CACHE, "bundles");
  if (!existsSync(dir)) return;
  const all = readdirSync(dir)
    .filter((d) => !d.endsWith(".tmp"))
    .map((d) => ({ d, t: existsSync(path.join(dir, d, "index.html")) ? statSync(path.join(dir, d)).mtimeMs : 0 }));
  all.sort((a, b) => b.t - a.t).slice(keep).forEach(({ d }) => rmSync(path.join(dir, d), { recursive: true, force: true }));
};
