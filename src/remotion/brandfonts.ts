/**
 * The product's own fonts (launchcut/assets/fonts, from extract_brand), registered as FontFaces and
 * loaded before the first frame, so headlines and UI render in the product's real typeface.
 */
import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import { asset } from "./asset";
import type { Brand } from "./types";

const INDIC = "'Noto Sans Devanagari Variable', 'Noto Sans Bengali Variable', 'Noto Sans Tamil Variable', 'Noto Sans Telugu Variable', 'Noto Sans Gujarati Variable'";
/** A CSS stack that starts with the brand family and falls back to the bundled faces. */
export const brandStack = (family: string) => `'${family}', 'Inter Variable', ${INDIC}, system-ui, sans-serif`;

const added = new Set<string>();

export const useBrandFonts = (brand: Brand) => {
  const files = brand.fontFiles ?? [];
  const key = files.map((f) => f.src).join("|");
  const [handle] = useState(() => (files.length ? delayRender("Loading brand fonts") : null));
  useEffect(() => {
    if (handle === null) return;
    const loads = files.map((f) => {
      const id = `${f.family}|${f.src}`;
      if (added.has(id)) return Promise.resolve();
      added.add(id);
      const face = new FontFace(f.family, `url("${asset(f.src)}")`, { weight: f.weight || "100 900", style: f.style || "normal", display: "block" });
      document.fonts.add(face);
      return face.load().catch(() => undefined);
    });
    Promise.all(loads).finally(() => continueRender(handle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, handle]);
};
