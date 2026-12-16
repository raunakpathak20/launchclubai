/**
 * Renders a film through a template: the template's palette and fonts, its own scene designs, its
 * transitions and its persistent overlay. Audio (voice, music, sfx) stays with LaunchVideo.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { ThemeContext } from "../theme";
import { TRANSITION_FRAMES, sceneStarts, type Scene, type TemplateId, type VideoSpec } from "../types";
import { TEMPLATE_DEFS } from "./index";
import { FieldOn, ProductInner, TplContext, applyBrandFaces, type VoLine } from "./kit";
import { tplTransition } from "./transitions";
import type { TemplateDef } from "./types";

const SceneOf: React.FC<{ T: TemplateDef; scene: Scene }> = ({ T, scene }) => {
  switch (scene.type) {
    case "hook":
      return <T.Hook scene={scene} />;
    case "title":
      return <T.Title scene={scene} />;
    case "stats":
      return <T.Stats scene={scene} />;
    case "end":
      return <T.End scene={scene} />;
    case "wordmark":
      return <T.Wordmark scene={scene} />;
    case "split":
      return <T.Split scene={scene} />;
    default:
      return (
        <T.Product scene={scene}>
          <ProductInner scene={scene} />
        </T.Product>
      );
  }
};

/** Families (first entry of each stack) and styles a template needs loaded before frame 0. */
export const templateFonts = (id: TemplateId) => {
  const T = TEMPLATE_DEFS[id];
  const fam = (s: string) => s.split(",")[0].replace(/'/g, "").trim();
  return [...new Set([T.fonts.display, T.fonts.text, T.fonts.mono, ...(id === "editorial" || id === "cinema" ? ["'Instrument Serif'"] : [])].filter(Boolean).map((s) => fam(s!)))];
};

export const TemplateFilm: React.FC<{ spec: VideoSpec; vo: VoLine[] }> = ({ spec, vo }) => {
  const T = TEMPLATE_DEFS[spec.template!];
  applyBrandFaces(spec.brand);
  const brand = useMemo(() => T.palette(spec.brand), [T, spec.brand]);
  const [c1, c2] = T.transitionColors(brand);
  const count = spec.scenes.length;
  const Overlay = T.Overlay;
  // the scene on screen (after its incoming transition's midpoint), for the base colour
  const frame = useCurrentFrame();
  const starts = sceneStarts(spec);
  let current = 0;
  starts.forEach((st, i) => {
    if (frame >= st + (i > 0 ? TRANSITION_FRAMES[spec.scenes[i].transition] / 2 : 0)) current = i;
  });
  return (
    <ThemeContext.Provider value={{ brand, font: T.fonts.text }}>
      <AbsoluteFill style={{ background: T.backdrop ? T.backdrop(brand, spec.scenes[current], current, spec) : brand.paper, fontFamily: T.fonts.text }}>
        <TransitionSeries>
          {spec.scenes.map((scene, i) => {
            const out: React.ReactNode[] = [];
            if (i > 0 && scene.transition !== "cut") {
              const t = tplTransition(scene.transition, T.transitions[scene.transition], c1, c2);
              out.push(<TransitionSeries.Transition key={`t-${scene.id}`} presentation={t.presentation} timing={t.timing} />);
            }
            out.push(
              <TransitionSeries.Sequence key={scene.id} durationInFrames={scene.durationInFrames}>
                <TplContext.Provider value={{ spec, index: i, count, vo }}>
                  <FieldOn c={T.productField(brand, scene, i)}>
                    <AbsoluteFill style={{ overflow: "hidden", color: brand.ink }}>
                      <SceneOf T={T} scene={scene} />
                    </AbsoluteFill>
                  </FieldOn>
                </TplContext.Provider>
              </TransitionSeries.Sequence>,
            );
            return out;
          })}
        </TransitionSeries>
        {Overlay ? (
          <TplContext.Provider value={{ spec, index: -1, count, vo }}>
            <Overlay />
          </TplContext.Provider>
        ) : null}
      </AbsoluteFill>
    </ThemeContext.Provider>
  );
};
