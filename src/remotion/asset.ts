import { getInputProps, getRemotionEnvironment, staticFile } from "remotion";

type Serve = { cache?: string; project?: string };
let serve: Serve | undefined;
const served = (): Serve => {
  if (serve) return serve;
  try {
    serve = ((getInputProps() as { serve?: Serve }).serve ?? {}) as Serve;
  } catch {
    serve = {};
  }
  return serve;
};

/**
 * Resolve a file path used by a film.
 * - absolute URLs and data URLs pass through;
 * - `assets/...` is the product's own folder (launchcut/assets in the user's repo), served during agent renders;
 * - `vo/...` and `music/...` are generated after bundling, served from the cache during agent renders;
 * - anything else is a static file of the bundle (in the Player: relative to the page).
 */
export const asset = (p: string) => {
  if (/^(https?:|data:|blob:|\/)/.test(p)) return p;
  if (getRemotionEnvironment().isPlayer) return `./${p}`;
  const s = served();
  if (s.project && p.startsWith("assets/")) return `${s.project}/${p}`;
  if (s.cache && /^(vo|music)\//.test(p)) return `${s.cache}/${p}`;
  return staticFile(p);
};
