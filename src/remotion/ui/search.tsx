import React from "react";
import { useCurrentFrame } from "remotion";
import { Typed, typedEnd, useUi, Window } from "../core/kit";
import { Mark } from "../core/Mark";
import { EASE, tween } from "../motion";
import { useTheme } from "../theme";
import type { Item } from "../types";
import { DESK, fx, fy, type Shot } from "./shot";

const Q_START = 8;
const CPS = 26;
const DEFAULT_Q = "When is the best time to visit Kyoto without the crowds?";
const DEFAULT_A =
  "Late November to early December and mid-January to February are the calmest windows [1]. Autumn colours peak around the third week of November, so arriving just after gives you the leaves with far fewer visitors [2]. Weekday mornings before 8 am are quietest at popular temples like Kiyomizu-dera [3].";

const Search: React.FC<{ D: number; items?: Item[] }> = ({ items }) => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand } = useTheme();
  const q = items?.[0]?.title ?? DEFAULT_Q;
  const a = items?.[1]?.title ?? DEFAULT_A;
  const enter = typedEnd(q, Q_START, CPS) + 6;
  const lift = tween(f, [enter, enter + 18], [0, 1], EASE.quintInOut);
  const words = a.split(" ");
  const streamStart = enter + 22;
  const shown = Math.max(0, Math.floor((f - streamStart) * 1.6));
  const sources = [
    ["kyoto-guide.travel", "Seasonal travel guide to Kyoto"],
    ["japanrail-notes.com", "Crowd levels by month, 2025 data"],
    ["templewalks.jp", "Visiting Kiyomizu-dera early"],
  ];
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title={brand.url.replace(/^https?:\/\//, "")}>
          <div style={{ position: "absolute", inset: 0 }}>
            {/* home logo fades out as we lift */}
            <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", justifyContent: "center", alignItems: "center", gap: 16, opacity: 1 - lift, transform: `translateY(${-lift * 40}px)` }}>
              <Mark size={54} color={ui.text} />
              <span style={{ fontSize: 56, fontWeight: 650, letterSpacing: "-0.045em" }}>{brand.name}</span>
            </div>
            <div
              style={{
                position: "absolute",
                left: 220 - lift * 160,
                width: 1000 + lift * 160 - 0,
                top: 360 - lift * 320,
                height: 72,
                borderRadius: 36,
                border: `1px solid ${ui.border}`,
                background: ui.surface,
                boxShadow: lift < 1 ? "0 4px 18px rgba(0,0,0,0.07)" : "none",
                display: "flex",
                alignItems: "center",
                padding: "0 28px",
                gap: 16,
                fontSize: 24,
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ui.text3} strokeWidth="2.2">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20 L16 16" strokeLinecap="round" />
              </svg>
              {f < Q_START ? <span style={{ color: ui.text3 }}>Ask anything</span> : <Typed text={q} start={Q_START} cps={CPS} focusUntil={enter} />}
              <div style={{ marginLeft: "auto", width: 44, height: 44, borderRadius: 99, background: f >= enter - 2 ? ui.accent : ui.subtle, color: ui.onAccent, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${f >= enter - 2 && f < enter + 4 ? 0.9 : 1})` }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={f >= enter - 2 ? ui.onAccent : ui.text3} strokeWidth="2.6" strokeLinecap="round">
                  <path d="M5 12 H19 M13 6 L19 12 L13 18" />
                </svg>
              </div>
            </div>
            {/* answer */}
            <div style={{ position: "absolute", left: 60, top: 140, width: 860, opacity: tween(f, [enter + 10, enter + 22], [0, 1]) }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 17, fontWeight: 600, color: ui.text2 }}>
                <Mark size={20} color={ui.accent} /> Answer
                {shown < words.length && f > streamStart ? <span style={{ fontWeight: 400, color: ui.text3 }}>· writing</span> : null}
              </div>
              <div style={{ marginTop: 20, fontSize: 29, lineHeight: 1.5, letterSpacing: "-0.012em" }}>
                {words.slice(0, shown).map((w, i) => {
                  const m = w.match(/^\[(\d)\](.*)$/) ?? w.match(/^(.*)\[(\d)\](.*)$/);
                  if (w.includes("[")) {
                    const n = w.replace(/[^\d]/g, "");
                    const rest = w.replace(/\[\d\]/, "");
                    return (
                      <span key={i}>
                        {rest}
                        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 26, height: 26, borderRadius: 7, background: ui.subtle, color: ui.text2, fontSize: 15, fontWeight: 600, verticalAlign: 3, margin: "0 4px" }}>{n}</span>{" "}
                      </span>
                    );
                  }
                  void m;
                  return <span key={i}>{w} </span>;
                })}
              </div>
            </div>
            {/* sources */}
            <div style={{ position: "absolute", left: 980, top: 140, width: 400 }}>
              <div style={{ fontSize: 17, fontWeight: 600, color: ui.text2, opacity: tween(f, [enter + 16, enter + 26], [0, 1]) }}>Sources</div>
              {sources.map(([d, t], i) => {
                const p = tween(f, [enter + 20 + i * 5, enter + 36 + i * 5], [0, 1], EASE.expoOut);
                return (
                  <div key={d} style={{ marginTop: 14, padding: "16px 18px", borderRadius: 12, border: `1px solid ${ui.border}`, background: ui.subtle, opacity: p, transform: `translateX(${(1 - p) * 30}px)` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: ui.text3 }}>
                      <span style={{ width: 20, height: 20, borderRadius: 6, background: ui.border, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: ui.text2, fontWeight: 700 }}>{i + 1}</span>
                      {d}
                    </div>
                    <div style={{ marginTop: 6, fontWeight: 600, fontSize: 17 }}>{t}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </Window>
      </div>
    </div>
  );
};

export const search: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: (_D) => {
    const enter = typedEnd(DEFAULT_Q, Q_START, CPS) + 6;
    return [
      { x: fx(620), y: fy(396), at: 0 },
      { x: fx(480), y: fy(260), at: enter + 24 },
      { x: fx(1000), y: fy(330), at: enter + 70 },
    ];
  },
  cues: (_D, items) => {
    const q = items?.[0]?.title ?? DEFAULT_Q;
    const enter = typedEnd(q, Q_START, CPS) + 6;
    return [
      { at: Q_START, sfx: "type", len: enter - Q_START - 4 },
      { at: enter - 2, sfx: "click" },
      { at: enter + 6, sfx: "swipe", vol: 0.3 },
    ];
  },
  Component: Search,
};
