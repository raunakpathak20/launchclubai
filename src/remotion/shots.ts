/**
 * Product shots by id: the built-in ones, plus custom shots a coding agent wrote for the product
 * (launchcut/shots/*.tsx in the user's repo, registered by the generated bundle entry).
 */
import { SHOTS, type Shot } from "./ui";
import type { Scene } from "./types";
import { tourKeys, type CamKey } from "./core/Camera";

const CUSTOM: Record<string, Shot> = {};
export const registerShots = (map: Record<string, Shot>) => Object.assign(CUSTOM, map);
export const customShot = (id?: string) => (id ? CUSTOM[id] : undefined);
/** What the agent needs to know about each registered custom shot (read through the ShotInfo composition). */
export const customShotInfo = () =>
  Object.fromEntries(
    Object.entries(CUSTOM).map(([k, v]) => {
      const frames = (v as Shot & { frames?: number }).frames;
      return [k, { frames: typeof frames === "number" && Number.isFinite(frames) ? Math.round(frames) : undefined, stage: v.stage, phone: v.stage.h > v.stage.w * 0.9 && v.stage.w < 1600, focus: v.focus(frames ?? 150).length }];
    }),
  );
export const hasShot = (s: Scene) => !!(customShot(s.shot) || s.ui);
/** The shot a scene shows: its custom shot when it names one, else its built-in UI. */
export const shotOf = (s: Scene): Shot => customShot(s.shot) ?? SHOTS[s.ui ?? "dashboard"];

/** Camera keys for a shot in a viewport: custom shots tour their focus points; built-in shots use the preset. */
export const shotKeys = (scene: Scene, shot: Shot, D: number, vw: number, vh: number, preset: () => CamKey[], opts: { tall?: boolean } = {}): CamKey[] => {
  if (!shot.frame) return preset();
  const focus = opts.tall && shot.tall?.focus ? shot.tall.focus(D) : shot.focus(D);
  return tourKeys(D, focus, shot.stage, shot.frame, vw, vh, { still: scene.camera === "static", zoom: opts.tall ? shot.tall?.zoom : undefined });
};
