import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, useVideoConfig } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import "./fonts";
import { SCENES, END_CLICK } from "./scenes";
import { FONT_FAMILY, FootageContext, ThemeContext } from "./theme";
import { makeTransition } from "./transitions";
import { type Cue } from "./ui";
import { hasShot, shotOf } from "./shots";
import { pageCues, rebuildCues } from "./footage";
import { DIMENSIONS } from "./types";
import { TRANSITION_FRAMES, sceneStarts, type VideoSpec } from "./types";
import { VO_LEAD, beatTimes } from "./vo";
import { TemplateFilm, templateFonts } from "./templates/Film";
import { brandStack, useBrandFonts } from "./brandfonts";

import { asset } from "./asset";
export { asset };


const useFonts = (family: string, extra: string[] = []) => {
  const [handle] = useState(() => delayRender("Loading fonts"));
  useEffect(() => {
    const fams = [family.split(",")[0].replace(/'/g, "").trim(), "Geist Mono Variable", "Inter Variable"];
    const loads = [
      ...fams.flatMap((f) => [400, 500, 600].map((w) => document.fonts.load(`${w} 64px "${f}"`))),
      ...extra.flatMap((f) => [400, 600, 800].flatMap((w) => [document.fonts.load(`${w} 64px "${f}"`), document.fonts.load(`italic ${w} 64px "${f}"`)])),
    ];
    Promise.all(loads)
      .catch(() => undefined)
      .finally(() => continueRender(handle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [family, handle]);
};

const SFX_FILE: Record<Cue["sfx"], string> = {
  click: "click",
  type: "type",
  success: "success",
  tap: "tap",
  pop: "pop",
  whoosh: "whoosh",
  swipe: "swipe",
};
const SFX_VOL: Record<Cue["sfx"], number> = { click: 0.55, type: 0.32, success: 0.45, tap: 0.4, pop: 0.3, whoosh: 0.32, swipe: 0.28 };

export const LaunchVideo: React.FC<VideoSpec> = (spec) => {
  useBrandFonts(spec.brand);
  const font = spec.brand.fontText ? brandStack(spec.brand.fontText) : FONT_FAMILY[spec.brand.font] ?? FONT_FAMILY.Inter;
  useFonts(font, spec.template ? templateFonts(spec.template) : []);
  const { durationInFrames } = useVideoConfig();
  const starts = sceneStarts(spec);

  /** Global cut point of each scene (after its incoming transition). */
  const cutAt = (i: number) => starts[i] + (i > 0 ? TRANSITION_FRAMES[spec.scenes[i].transition] : 0);

  const vo = useMemo(
    () =>
      spec.voiceover
        ? spec.scenes
            .flatMap((s, i) => {
              if (s.type === "page" && s.beats?.length) {
                const t = beatTimes(s).beats;
                return s.beats.map((b, j) => (b.voFile && b.voFrames ? { id: `${s.id}-${j}`, file: b.voFile, from: starts[i] + t[j].voAt, len: Math.ceil(b.voFrames), text: b.vo, words: undefined as number[] | undefined } : null));
              }
              return [s.voFile && s.voFrames ? { id: s.id, file: s.voFile, from: s.voAt !== undefined ? starts[i] + s.voAt : cutAt(i) + VO_LEAD, len: Math.ceil(s.voFrames), text: s.vo ?? "", words: s.voWords } : null];
            })
            .filter((x): x is NonNullable<typeof x> => !!x)
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec],
  );

  const cues = useMemo(() => {
    if (!spec.sfx) return [] as (Cue & { abs: number })[];
    const out: (Cue & { abs: number })[] = [];
    spec.scenes.forEach((s, i) => {
      const st = starts[i];
      if (i > 0 && (s.transition === "push" || s.transition === "wipe" || s.transition === "zoom")) out.push({ at: 0, abs: st - 2, sfx: "whoosh" });
      if ((s.type === "ui" || s.type === "split" || s.type === "exploded") && hasShot(s)) {
        shotOf(s).cues(s.durationInFrames, s.type === "ui" ? s.items : undefined).forEach((c) => out.push({ ...c, abs: st + c.at }));
      }
      if (s.type === "page") pageCues(s, spec.footage?.find((x) => x.id === s.asset), s.durationInFrames, DIMENSIONS[spec.aspect].height > DIMENSIONS[spec.aspect].width * 1.2).forEach((c) => out.push({ ...c, abs: st + c.at }));
      if (s.type === "rebuild") rebuildCues(spec.footage?.find((x) => x.id === s.asset), s.durationInFrames).forEach((c) => out.push({ ...c, abs: st + c.at }));
      if (s.type === "end" && !spec.template) out.push({ at: 0, abs: st + END_CLICK, sfx: "click" });
      if (s.type === "wordmark") out.push({ at: 0, abs: st + 4, sfx: "pop", vol: 0.25 });
    });
    return out.filter((c) => c.abs >= 0 && c.abs < durationInFrames);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, durationInFrames]);

  /** Music sits under the VO: duck to ~35% while anyone is talking, with 8-frame ramps. */
  const musicVol = (f: number) => {
    const fade = interpolate(f, [0, 8, durationInFrames - 45, durationInFrames - 2], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    let duck = 0;
    for (const v of vo) {
      const d = interpolate(f, [v.from - 8, v.from, v.from + v.len, v.from + v.len + 10], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      duck = Math.max(duck, d);
    }
    return 0.5 * fade * (1 - 0.62 * duck);
  };

  return (
    <ThemeContext.Provider value={{ brand: spec.brand, font }}>
      <FootageContext.Provider value={spec.footage ?? []}>
      <AbsoluteFill style={{ backgroundColor: spec.brand.paper, fontFamily: font }}>
        {spec.template ? (
          <TemplateFilm spec={spec} vo={vo} />
        ) : (
          <TransitionSeries>
            {spec.scenes.map((scene, i) => {
              const Comp = SCENES[scene.type] ?? SCENES.title;
              const out: React.ReactNode[] = [];
              if (i > 0 && scene.transition !== "cut") {
                const color = scene.field === "accent" ? spec.brand.ink : spec.brand.accent;
                const t = makeTransition(scene.transition, color);
                out.push(<TransitionSeries.Transition key={`t-${scene.id}`} presentation={t.presentation} timing={t.timing} />);
              }
              out.push(
                <TransitionSeries.Sequence key={scene.id} durationInFrames={scene.durationInFrames}>
                  <Comp scene={scene} />
                </TransitionSeries.Sequence>,
              );
              return out;
            })}
          </TransitionSeries>
        )}

        {spec.musicFile ? <Audio src={asset(spec.musicFile)} volume={musicVol} /> : spec.music !== "none" ? <Audio src={asset(`sfx/music-${spec.music}.wav`)} volume={musicVol} /> : null}

        {vo.map((v) => (
          <Sequence key={`vo-${v.id}`} from={v.from} durationInFrames={v.len + 4} layout="none">
            <Audio src={asset(v.file)} volume={1} />
          </Sequence>
        ))}

        {cues.map((c, k) => (
          <Sequence key={`sfx-${k}`} from={Math.round(c.abs)} durationInFrames={c.sfx === "type" ? Math.max(4, Math.round(c.len ?? 20)) : 40} layout="none">
            <Audio src={asset(`sfx/${SFX_FILE[c.sfx]}.wav`)} volume={(c.vol ?? 1) * SFX_VOL[c.sfx]} loop={c.sfx === "type"} />
          </Sequence>
        ))}
      </AbsoluteFill>
      </FootageContext.Provider>
    </ThemeContext.Provider>
  );
};
