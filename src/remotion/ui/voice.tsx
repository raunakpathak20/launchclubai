import React from "react";
import { useCurrentFrame } from "remotion";
import { Button, useUi, Window } from "../core/kit";
import { Cursor } from "../core/Cursor";
import { Mark } from "../core/Mark";
import { EASE, rand, tween } from "../motion";
import { useTheme } from "../theme";
import type { Item } from "../types";
import { DESK, cx, cy, fx, fy, type Shot } from "./shot";

const PICK = 16;
const GEN = 34;
const PLAY = GEN + 4 + 14;
const DEFAULT_SCRIPT = "The night was quiet, until the first notes of a song drifted across the water and the whole harbour seemed to hold its breath.";
const VOICES = [
  ["Ava", "Narrative · American"],
  ["Marcus", "Deep · British"],
  ["Elena", "Warm · Spanish"],
  ["Kenji", "Calm · Japanese"],
  ["Noor", "Bright · Arabic"],
];

const Voice: React.FC<{ D: number; items?: Item[] }> = ({ D, items }) => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand } = useTheme();
  const script = items?.[0]?.title ?? DEFAULT_SCRIPT;
  const words = script.split(" ");
  const playEnd = Math.max(PLAY + 30, D - 12);
  const prog = tween(f, [PLAY, playEnd], [0, 1]);
  const spoken = Math.floor(prog * words.length);
  const selected = f >= PICK ? 0 : 1;
  const BARS = 120;
  const sliders = [
    ["Stability", 0.42, 0.55],
    ["Similarity", 0.78, 0.78],
    ["Style exaggeration", 0.2, 0.34],
  ] as const;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title={`${brand.name} · Studio`}>
          <div style={{ position: "absolute", inset: 0, display: "flex" }}>
            <div style={{ flex: 1, padding: "44px 56px", display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, color: ui.text2, fontSize: 16 }}>
                <Mark size={22} color={ui.text} /> <span style={{ color: ui.text, fontWeight: 600 }}>Text to speech</span> · Untitled project
              </div>
              <div style={{ marginTop: 40, fontSize: 40, lineHeight: 1.38, letterSpacing: "-0.02em", fontWeight: 450, maxWidth: 820 }}>
                {words.map((w, i) => (
                  <span key={i} style={{ color: f >= PLAY && i < spoken ? ui.text : f >= PLAY ? ui.text3 : ui.text, transition: "none" }}>
                    {w}{" "}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: "auto", border: `1px solid ${ui.border}`, borderRadius: 14, padding: "20px 24px", display: "flex", alignItems: "center", gap: 22 }}>
                <div style={{ width: 52, height: 52, borderRadius: 99, background: ui.text, color: ui.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {f >= PLAY && prog < 1 ? (
                    <svg width="18" height="18" viewBox="0 0 18 18">
                      <rect x="3" y="2" width="4" height="14" rx="1" fill="currentColor" />
                      <rect x="11" y="2" width="4" height="14" rx="1" fill="currentColor" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 18 18">
                      <path d="M4 2 L16 9 L4 16 Z" fill="currentColor" />
                    </svg>
                  )}
                </div>
                <div style={{ flex: 1, height: 64, display: "flex", alignItems: "center", gap: 3 }}>
                  {Array.from({ length: BARS }).map((_, i) => {
                    const t = i / BARS;
                    const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.6);
                    const syll = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31)) * (0.6 + 0.4 * rand(i));
                    const gap = Math.sin(i * 0.17) > 0.93 ? 0.15 : 1;
                    const h = Math.max(0.06, env * syll * gap);
                    const gen = tween(f, [GEN + 4 + t * 12, GEN + 10 + t * 12], [0, 1]);
                    const played = t < prog;
                    return <div key={i} style={{ flex: 1, height: `${h * 100 * gen}%`, minHeight: 3, borderRadius: 3, background: played ? ui.text : ui.text3 }} />;
                  })}
                </div>
                <div style={{ fontVariantNumeric: "tabular-nums", color: ui.text2, fontSize: 16, width: 96, textAlign: "right" }}>
                  0:{String(Math.floor(prog * 7)).padStart(2, "0")} / 0:07
                </div>
              </div>
            </div>
            <div style={{ width: 400, borderLeft: `1px solid ${ui.border}`, padding: "40px 32px", background: ui.dark ? "#111113" : "#fbfbfa" }}>
              <div style={{ fontSize: 15, color: ui.text2, fontWeight: 600 }}>Voice</div>
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                {VOICES.map(([n, d], i) => {
                  const on = i === selected;
                  return (
                    <div key={n} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderRadius: 12, border: `1px solid ${on ? ui.text : ui.border}`, background: on ? ui.surface : "transparent" }}>
                      <div style={{ width: 38, height: 38, borderRadius: 99, background: ["#d9cbb5", "#9aa5b1", "#d7a99a", "#a9c2b0", "#c9b8d9"][i] }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 17 }}>{n}</div>
                        <div style={{ color: ui.text3, fontSize: 14 }}>{d}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 20 }}>
                {sliders.map(([l, a, b]) => {
                  const v = a + (b - a) * tween(f, [PICK + 4, PICK + 20], [0, 1], EASE.quintInOut);
                  return (
                    <div key={l}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, color: ui.text2 }}>
                        <span>{l}</span>
                        <span>{Math.round(v * 100)}%</span>
                      </div>
                      <div style={{ marginTop: 10, height: 4, borderRadius: 4, background: ui.border, position: "relative" }}>
                        <div style={{ width: `${v * 100}%`, height: "100%", borderRadius: 4, background: ui.text }} />
                        <div style={{ position: "absolute", left: `calc(${v * 100}% - 9px)`, top: -7, width: 18, height: 18, borderRadius: 99, background: ui.surface, border: `2px solid ${ui.text}` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ position: "absolute", left: 32, right: 32, bottom: 40 }}>
                <Button label="Generate speech" pressAt={GEN} loadFor={14} successLabel="Generated" h={54} size={17} />
              </div>
            </div>
          </div>
        </Window>
      </div>
      <Cursor
        showAt={2}
        keys={[
          { at: 0, x: cx(900), y: cy(700) },
          { at: PICK - 2, x: cx(1040 + 140), y: cy(40 + 30 + 14 + 31) },
          { at: PICK, x: cx(1040 + 140), y: cy(40 + 30 + 14 + 31), click: true },
          { at: GEN - 3, x: cx(1040 + 200), y: cy(856 - 40 - 27) },
          { at: GEN, x: cx(1040 + 200), y: cy(856 - 40 - 27), click: true },
          { at: GEN + 40, x: cx(1000), y: cy(860) },
        ]}
        hideAt={GEN + 30}
      />
    </div>
  );
};

export const voice: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: () => [
    { x: fx(1230), y: fy(220), at: 0 },
    { x: fx(1230), y: fy(760), at: GEN - 6 },
    { x: fx(560), y: fy(300), at: PLAY + 6 },
  ],
  cues: () => [
    { at: PICK, sfx: "click" },
    { at: GEN, sfx: "click" },
    { at: GEN + 18, sfx: "pop", vol: 0.3 },
  ],
  Component: Voice,
};
