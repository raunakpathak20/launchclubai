import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Camera, presetKeys } from "./core/Camera";
import { Cursor } from "./core/Cursor";
import { Wordmark } from "./core/Mark";
import { Body, Headline, Kicker } from "./core/Type";
import { CountUp, shadow, useUi } from "./core/kit";
import { EASE, tween, useLayout } from "./motion";
import { FieldContext, fieldColors, useField, useTheme } from "./theme";
import type { Scene, SceneType } from "./types";
import { shotKeys, shotOf } from "./shots";
import { Caption } from "./core/Caption";
import { ClipScene, HookScene, PageScene, RebuildScene } from "./footage";

/* ---------------------------------------------------------------- frame */

const SceneFrame: React.FC<{ scene: Scene; children: React.ReactNode }> = ({ scene, children }) => {
  const { brand, font } = useTheme();
  const c = fieldColors(brand, scene.field);
  return (
    <FieldContext.Provider value={c}>
      <AbsoluteFill style={{ background: c.bg, color: c.fg, fontFamily: font, overflow: "hidden" }}>{children}</AbsoluteFill>
    </FieldContext.Provider>
  );
};

/** Slow continuous push so no frame is ever dead-still. */
const useDrift = (amount = 0.03) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return 1 + tween(f, [0, durationInFrames], [0, amount], (t) => t);
};

const CornerMark: React.FC = () => {
  const field = useField();
  const { portrait } = useLayout();
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: portrait ? 80 : 110, top: portrait ? 110 : 84, opacity: tween(f, [2, 14], [0, 0.9]) }}>
      <Wordmark size={30} color={field.fg} />
    </div>
  );
};

/* ---------------------------------------------------------------- title */

const TitleScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { landscape, portrait } = useLayout();
  const drift = useDrift(0.035);
  const words = scene.headline.replace(/\n/g, " ").split(" ").length;
  const short = !scene.headline.includes("\n") && words <= 3;
  const size = short ? (landscape ? 210 : portrait ? 150 : 150) : landscape ? 148 : portrait ? 124 : 112;
  const align = short ? "center" : "left";
  return (
    <>
      {!short ? <CornerMark /> : null}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: short ? "center" : "flex-start",
          padding: short ? 60 : portrait ? "0 80px" : "0 110px",
          transform: `scale(${drift})`,
          transformOrigin: short ? "50% 50%" : "0% 50%",
        }}
      >
        {scene.kicker ? (
          <div style={{ marginBottom: 34 }}>
            <Kicker text={scene.kicker} size={landscape ? 32 : 30} align={align} />
          </div>
        ) : null}
        <Headline text={scene.headline} highlight={scene.highlight} size={size} delay={scene.kicker ? 4 : 0} align={align} />
      </AbsoluteFill>
    </>
  );
};

/* ------------------------------------------------------------- ui shot */

export const UiScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const shot = shotOf(scene);
  const desk = shot.stage.w > shot.stage.h;
  const base = desk && !landscape ? 1.0 : 0.86;
  // A desktop stage in a tall frame is shown at about half size, so zoom in further to keep UI text readable on a phone.
  const macro = (!desk || landscape ? 2.0 : portrait ? 2.5 : 2.3) * (!landscape ? shot.tall?.zoom ?? 1 : 1);
  const focus = !landscape && shot.tall?.focus ? shot.tall.focus(D) : shot.focus(D);
  const { width: vw, height: vh } = useVideoConfig();
  const keys = shotKeys(scene, shot, D, vw, vh, () => presetKeys(scene.camera ?? "push", D, focus, base, macro), { tall: !landscape });
  const S = shot.Component;
  return (
    <>
      <Camera keys={keys} stageW={shot.stage.w} stageH={shot.stage.h} blur={shot.blur ?? 1}>
        <S D={D} items={scene.items} />
      </Camera>
      {scene.headline ? <Caption text={scene.headline} /> : null}
    </>
  );
};

/* ---------------------------------------------------------------- split */

const SplitScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width, height, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const shot = shotOf(scene);
  const S = shot.Component;
  const box = landscape ? { x: width * 0.4, y: 0, w: width * 0.6, h: height } : { x: 0, y: height * (portrait ? 0.4 : 0.44), w: width, h: height * (portrait ? 0.6 : 0.56) };
  const keys = shotKeys(scene, shot, D, box.w, box.h, () => presetKeys(scene.camera ?? "push", D, shot.focus(D), landscape ? 1.5 : shot.stage.w > shot.stage.h ? 1.9 : 1.3));
  return (
    <>
      <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, transform: `translateX(${(1 - tween(f, [0, 22], [0, 1], EASE.expoOut)) * 60}px)` }}>
        <Camera keys={keys} stageW={shot.stage.w} stageH={shot.stage.h} w={box.w} h={box.h} blur={shot.blur ?? 1}>
          <S D={D} items={undefined} />
        </Camera>
      </div>
      <SplitText scene={scene} width={landscape ? width * 0.36 : width - 160} left={landscape ? 110 : 80} top={landscape ? undefined : portrait ? 200 : 90} />
    </>
  );
};

const SplitText: React.FC<{ scene: Scene; width: number; left: number; top?: number }> = ({ scene, width, left, top }) => {
  const f = useCurrentFrame();
  const field = useField();
  const { landscape, portrait } = useLayout();
  const items = (scene.items ?? []).slice(0, 3);
  return (
    <div style={{ position: "absolute", left, width, top: top ?? 0, bottom: top === undefined ? 0 : undefined, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      {scene.kicker ? (
        <div style={{ marginBottom: 26 }}>
          <Kicker text={scene.kicker} size={28} />
        </div>
      ) : null}
      <Headline text={scene.headline} highlight={scene.highlight} size={landscape ? 92 : portrait ? 96 : 76} delay={2} />
      {items.length ? (
        <div style={{ marginTop: landscape ? 54 : 36, display: "flex", flexDirection: "column" }}>
          {items.map((it, i) => {
            const s = 16 + i * 6;
            const rule = tween(f, [s, s + 20], [0, 1], EASE.expoOut);
            const p = tween(f, [s + 3, s + 18], [0, 1], EASE.expoOut);
            return (
              <div key={it.title} style={{ position: "relative", padding: "20px 0" }}>
                <div style={{ position: "absolute", left: 0, top: 0, height: 1, width: `${rule * 100}%`, background: field.rule }} />
                <div style={{ opacity: p, transform: `translateY(${(1 - p) * 10}px)`, display: "flex", gap: 18, alignItems: "baseline" }}>
                  <span style={{ fontSize: 22, color: field.muted, fontVariantNumeric: "tabular-nums", width: 34 }}>0{i + 1}</span>
                  <div>
                    <div style={{ fontSize: landscape ? 30 : 32, fontWeight: 560, letterSpacing: "-0.02em" }}>{it.title}</div>
                    {it.description ? <div style={{ fontSize: 23, color: field.muted, marginTop: 6, lineHeight: 1.35 }}>{it.description}</div> : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------- exploded */

const CARD_SPOTS = [
  { x: 1380, y: 250 },
  { x: 300, y: 620 },
  { x: 1260, y: 900 },
];

export const ExplodedScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { width, height, durationInFrames: D } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const ui = useUi();
  const { font } = useTheme();
  const shot = shotOf(scene);
  const S = shot.Component;
  const t = tween(f, [0, D], [0, 1], EASE.cubicInOut);
  const rx = 50 - t * 18;
  const rz = -26 + t * 12;
  const scale = ((landscape ? width * 0.78 : width * 1.05) / shot.stage.w) * (0.92 + t * 0.1);
  const items = (scene.items ?? []).slice(0, 3);
  return (
    <>
      <AbsoluteFill style={{ perspective: 2600, perspectiveOrigin: "50% 30%" }}>
        <div
          style={{
            position: "absolute",
            left: width / 2 - shot.stage.w / 2,
            top: height * (portrait ? 0.58 : 0.56) - shot.stage.h / 2,
            width: shot.stage.w,
            height: shot.stage.h,
            transformStyle: "preserve-3d",
            transform: `scale(${scale}) rotateX(${rx}deg) rotateZ(${rz}deg)`,
          }}
        >
          <S D={D} items={undefined} />
          {items.map((it, i) => {
            const spot = CARD_SPOTS[i];
            const s = 10 + i * 7;
            const up = tween(f, [s, s + 26], [0, 1], EASE.expoOut);
            const z = up * (150 + i * 80);
            return (
              <React.Fragment key={it.title}>
                <div
                  style={{
                    position: "absolute",
                    left: spot.x - 190,
                    top: spot.y - 90,
                    width: 380,
                    height: 180,
                    borderRadius: 24,
                    background: "rgba(0,0,0,0.35)",
                    filter: `blur(${10 + up * 26}px)`,
                    opacity: up * 0.55,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: spot.x - 190,
                    top: spot.y - 90,
                    width: 380,
                    height: 180,
                    borderRadius: 24,
                    background: ui.surface,
                    border: `1px solid ${ui.border}`,
                    boxShadow: shadow(ui.dark, 0.6),
                    transform: `translateZ(${z}px)`,
                    opacity: tween(f, [s, s + 6], [0, 1]),
                    padding: "28px 32px",
                    fontFamily: font,
                    color: ui.text,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                  }}
                >
                  {it.value ? (
                    <div style={{ fontSize: 64, fontWeight: 620, letterSpacing: "-0.045em", lineHeight: 1 }}>
                      <CountUp value={it.value} start={s + 4} dur={30} />
                    </div>
                  ) : null}
                  <div style={{ fontSize: 24, color: ui.text2, marginTop: 12, letterSpacing: "-0.01em" }}>{it.title}</div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </AbsoluteFill>
      {scene.headline ? (
        <div style={{ position: "absolute", left: portrait ? 80 : 110, top: portrait ? 200 : 96, width: landscape ? 1100 : width - 160 }}>
          {scene.kicker ? (
            <div style={{ marginBottom: 22 }}>
              <Kicker text={scene.kicker} size={28} />
            </div>
          ) : null}
          <Headline text={scene.headline} highlight={scene.highlight} size={landscape ? 88 : 84} delay={2} />
        </div>
      ) : null}
    </>
  );
};

/* ---------------------------------------------------------------- stats */

const StatsScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const field = useField();
  const { brand } = useTheme();
  const { landscape, portrait } = useLayout();
  const items = (scene.items ?? []).slice(0, 3);
  const indian = brand.currency === "₹";
  const longest = Math.max(...items.map((it) => (it.value ?? "").length));
  const k = landscape && longest >= 6 ? 0.8 : 1;
  return (
    <>
      <AbsoluteFill style={{ padding: portrait ? "200px 80px" : landscape ? "110px 110px" : "90px 80px", justifyContent: "space-between" }}>
        <div>
          {scene.kicker ? (
            <div style={{ marginBottom: 24 }}>
              <Kicker text={scene.kicker} size={28} />
            </div>
          ) : null}
          <Headline text={scene.headline} highlight={scene.highlight} size={landscape ? 96 : portrait ? 96 : 78} />
        </div>
        <div style={{ display: "flex", flexDirection: landscape ? "row" : "column", gap: landscape ? 60 : portrait ? 50 : 26 }}>
          {items.map((it, i) => {
            const s = 10 + i * 6;
            const rule = tween(f, [s, s + 24], [0, 1], EASE.expoOut);
            const p = tween(f, [s + 4, s + 20], [0, 1], EASE.expoOut);
            return (
              <div key={it.title} style={{ flex: 1, position: "relative", paddingTop: landscape ? 30 : 22 }}>
                <div style={{ position: "absolute", left: 0, top: 0, height: 2, width: `${rule * 100}%`, background: field.fg, opacity: 0.85 }} />
                <div style={{ fontSize: (landscape ? 150 : portrait ? 140 : 104) * k, fontWeight: 600, letterSpacing: "-0.055em", lineHeight: 1, opacity: p }}>
                  <CountUp value={it.value ?? ""} start={s + 4} dur={40} indian={indian} />
                </div>
                <div style={{ fontSize: landscape ? 28 : 30, color: field.muted, marginTop: 14, opacity: p, letterSpacing: "-0.01em" }}>{it.title}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </>
  );
};

/* ------------------------------------------------------------- wordmark */

const WordmarkScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const field = useField();
  const { landscape } = useLayout();
  const drift = useDrift(0.04);
  return (
    <>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${drift})` }}>
        <Wordmark size={landscape ? 170 : 130} color={field.fg} animate start={2} />
        {scene.headline ? (
          <div style={{ marginTop: 44 }}>
            <div style={{ opacity: 0.8 }}>
              <Body size={landscape ? 38 : 36} delay={20} align="center">
                <span style={{ color: field.fg }}>{scene.headline}</span>
              </Body>
            </div>
          </div>
        ) : null}
      </AbsoluteFill>
    </>
  );
};

/* ------------------------------------------------------------------ end */

export const END_CLICK = 40;

const EndScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const field = useField();
  const { brand, font } = useTheme();
  const { width, height } = useVideoConfig();
  const { landscape, portrait } = useLayout();
  const ctaY = height * (portrait ? 0.6 : 0.64);
  const ctaH = landscape ? 88 : 96;
  const pillBg = scene.field === "accent" ? field.fg : brand.accent;
  const pillFg = scene.field === "accent" ? field.bg : brand.onAccent;
  const pIn = tween(f, [14, 30], [0, 1], EASE.expoOut);
  const d = f - END_CLICK;
  const press = d >= 0 && d < 7 ? Math.sin((d / 7) * Math.PI) : 0;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: portrait ? 200 : 96, display: "flex", justifyContent: "center", opacity: tween(f, [0, 12], [0, 1]) }}>
        <Wordmark size={landscape ? 40 : 44} color={field.fg} />
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 0, height: ctaY - (landscape ? 60 : 80), display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
        <Headline text={scene.headline} highlight={scene.highlight} size={landscape ? 136 : portrait ? 118 : 104} align="center" delay={2} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: ctaY, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div
          style={{
            height: ctaH,
            padding: `0 ${ctaH * 0.5}px`,
            borderRadius: ctaH / 2,
            background: pillBg,
            color: pillFg,
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: font,
            fontSize: ctaH * 0.36,
            fontWeight: 600,
            letterSpacing: "-0.015em",
            opacity: pIn,
            transform: `translateY(${(1 - pIn) * 20}px) scale(${1 - press * 0.04})`,
          }}
        >
          {brand.cta}
          <svg width={ctaH * 0.3} height={ctaH * 0.3} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ transform: `translateX(${tween(f, [END_CLICK, END_CLICK + 10], [0, 4])}px)` }}>
            <path d="M5 12 H19 M13 6 L19 12 L13 18" />
          </svg>
        </div>
        <div style={{ fontSize: landscape ? 30 : 32, color: field.muted, opacity: tween(f, [22, 36], [0, 1]), letterSpacing: "-0.01em" }}>{brand.url.replace(/^https?:\/\//, "")}</div>
      </div>
      <Cursor
        size={34}
        showAt={18}
        hideAt={END_CLICK + 26}
        keys={[
          { at: 18, x: width * 0.72, y: height * 0.9 },
          { at: END_CLICK - 2, x: width / 2 + 70, y: ctaY + ctaH * 0.55 },
          { at: END_CLICK, x: width / 2 + 70, y: ctaY + ctaH * 0.55, click: true },
          { at: END_CLICK + 40, x: width / 2 + 120, y: ctaY + ctaH * 1.4 },
        ]}
      />
    </>
  );
};

const framed = (C: React.FC<{ scene: Scene }>): React.FC<{ scene: Scene }> => {
  const F: React.FC<{ scene: Scene }> = ({ scene }) => (
    <SceneFrame scene={scene}>
      <C scene={scene} />
    </SceneFrame>
  );
  return F;
};

export const SCENES: Record<SceneType, React.FC<{ scene: Scene }>> = {
  hook: framed(HookScene),
  title: framed(TitleScene),
  ui: framed(UiScene),
  split: framed(SplitScene),
  exploded: framed(ExplodedScene),
  stats: framed(StatsScene),
  wordmark: framed(WordmarkScene),
  end: framed(EndScene),
  page: framed(PageScene),
  clip: framed(ClipScene),
  rebuild: framed(RebuildScene),
};
