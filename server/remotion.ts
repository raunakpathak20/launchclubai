import path from "node:path";
import { existsSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import type { VideoSpec } from "../src/remotion/types";

const ROOT = path.resolve(import.meta.dirname, "..");

/** Prefer a system Chrome headless shell when present (e.g. Playwright's), else let Remotion download one. */
const CANDIDATES = [
  process.env.REMOTION_CHROME,
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell",
].filter(Boolean) as string[];
export const browserExecutable = CANDIDATES.find((p) => existsSync(p)) ?? null;

let bundlePromise: Promise<string> | null = null;
export const getBundle = () => {
  if (!bundlePromise) {
    bundlePromise = bundle({
      entryPoint: path.join(ROOT, "src/remotion/index.ts"),
      publicDir: path.join(ROOT, "public"),
    });
  }
  return bundlePromise;
};

const comp = async (spec: VideoSpec) => {
  const serveUrl = await getBundle();
  const composition = await selectComposition({ serveUrl, id: "LaunchVideo", inputProps: spec, browserExecutable });
  return { serveUrl, composition };
};

export const renderVideo = async (spec: VideoSpec, outputLocation: string, onProgress?: (p: number) => void, frameRange?: [number, number]) => {
  const { serveUrl, composition } = await comp(spec);
  await renderMedia({
    serveUrl,
    composition,
    codec: "h264",
    outputLocation,
    frameRange,
    inputProps: spec,
    browserExecutable,
    imageFormat: "jpeg",
    jpegQuality: 92,
    crf: 18,
    concurrency: Number(process.env.RENDER_CONCURRENCY ?? 4),
    chromiumOptions: { gl: "swangle" },
    onProgress: ({ progress }) => onProgress?.(progress),
  });
  return outputLocation;
};

export const renderFrame = async (spec: VideoSpec, frame: number, output: string, scale = 0.5) => {
  const { serveUrl, composition } = await comp(spec);
  await renderStill({ serveUrl, composition, frame, output, inputProps: spec, browserExecutable, scale, imageFormat: output.endsWith(".png") ? "png" : "jpeg", jpegQuality: 92, chromiumOptions: { gl: "swangle" } });
  return output;
};
