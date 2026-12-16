import React from "react";
import { useCurrentFrame } from "remotion";
import { Typed, typedEnd, useUi, Window } from "../core/kit";
import { Mark } from "../core/Mark";
import { EASE, tween } from "../motion";
import { MONO, useTheme } from "../theme";
import type { Item } from "../types";
import { DESK, fx, fy, type Shot } from "./shot";

const START = 6;
const CPS = 30;
const DEFAULT_Q = "Prove there are infinitely many primes.";
const DEFAULT_A =
  "Suppose there were only finitely many primes, p₁, p₂, …, pₙ. | N = p₁ · p₂ · … · pₙ + 1 | Dividing N by any pᵢ leaves a remainder of 1, so no pᵢ divides N. Then N is either prime itself or has a prime factor missing from our list. Either way the list was incomplete, so there are infinitely many primes. ∎";

const Chat: React.FC<{ D: number; items?: Item[] }> = ({ items }) => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand } = useTheme();
  const q = items?.[0]?.title ?? DEFAULT_Q;
  const a = items?.[1]?.title ?? DEFAULT_A;
  const sent = typedEnd(q, START, CPS) + 6;
  const thinkEnd = sent + 24;
  const words = a.split(" ");
  const shown = Math.max(0, Math.floor((f - thinkEnd - 2) * 1.5));
  const bubble = tween(f, [sent, sent + 12], [0, 1], EASE.expoOut);
  const convos = items?.[0] ? [q.replace(/[.?]$/, "").slice(0, 24), "Weekend in Lisbon", "Explain transformers", "Sourdough timing", "Compare e-bikes"] : ["Prime number proof", "Orbital mechanics", "Refactor parser", "Trip to Lisbon", "Explain transformers"];
  // render answer: segments separated by " | " become a math block
  const text = words.slice(0, shown).join(" ");
  const parts = text.split("|");
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title={brand.url.replace(/^https?:\/\//, "")}>
          <div style={{ position: "absolute", inset: 0, display: "flex" }}>
            <div style={{ width: 280, borderRight: `1px solid ${ui.border}`, padding: "26px 18px", background: ui.dark ? "#0f0f11" : "#fbfbfa" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 650, fontSize: 19, padding: "0 10px 22px" }}>
                <Mark size={22} color={ui.text} /> {brand.name}
              </div>
              <div style={{ padding: "10px 12px", borderRadius: 9, border: `1px solid ${ui.border}`, fontSize: 15, color: ui.text2, marginBottom: 18 }}>+ New chat</div>
              {convos.map((c, i) => (
                <div key={c} style={{ padding: "10px 12px", borderRadius: 8, fontSize: 15, color: i === 0 ? ui.text : ui.text2, background: i === 0 ? ui.subtle : undefined }}>
                  {c}
                </div>
              ))}
            </div>
            <div style={{ flex: 1, position: "relative" }}>
              <div style={{ height: 64, display: "flex", alignItems: "center", padding: "0 34px", borderBottom: `1px solid ${ui.border}`, gap: 10, fontSize: 16, fontWeight: 600 }}>
                {brand.name} 2 <span style={{ color: ui.text3, fontWeight: 400 }}>· Reasoning</span>
                <span style={{ color: ui.text3 }}>▾</span>
              </div>
              <div style={{ position: "absolute", left: 120, right: 120, top: 100 }}>
                {f >= sent ? (
                  <div style={{ display: "flex", justifyContent: "flex-end", opacity: bubble, transform: `translateY(${(1 - bubble) * 16}px)` }}>
                    <div style={{ padding: "16px 22px", borderRadius: 20, background: ui.subtle, fontSize: 24, maxWidth: 640 }}>{q}</div>
                  </div>
                ) : null}
                {f >= sent + 8 ? (
                  <div style={{ marginTop: 34, display: "flex", gap: 18 }}>
                    <div style={{ flexShrink: 0, marginTop: 4 }}>
                      <Mark size={30} color={ui.text} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, color: ui.text3, display: "flex", alignItems: "center", gap: 8 }}>
                        {f < thinkEnd ? (
                          <span
                            style={{
                              backgroundImage: `linear-gradient(90deg, ${ui.text3} 0%, ${ui.text} ${((f * 6) % 160) - 30}%, ${ui.text3} ${((f * 6) % 160) + 10}%)`,
                              WebkitBackgroundClip: "text",
                              backgroundClip: "text",
                              color: "transparent",
                            }}
                          >
                            Thinking…
                          </span>
                        ) : (
                          <span>Thought for 4 seconds ›</span>
                        )}
                      </div>
                      <div style={{ marginTop: 14, fontSize: 26, lineHeight: 1.55, letterSpacing: "-0.01em" }}>
                        {parts.map((p, i) =>
                          i === 1 ? (
                            <div key={i} style={{ margin: "16px 0", padding: "18px 24px", borderRadius: 12, background: ui.subtle, fontFamily: MONO, fontSize: 25 }}>
                              {p.trim()}
                            </div>
                          ) : (
                            <span key={i}>{p.trim()} </span>
                          ),
                        )}
                        {shown > 0 && shown < words.length ? <span style={{ display: "inline-block", width: 12, height: 12, borderRadius: 99, background: ui.text, verticalAlign: 2 }} /> : null}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
              <div style={{ position: "absolute", left: 120, right: 120, bottom: 36, height: 74, borderRadius: 18, border: `1px solid ${ui.border}`, background: ui.surface, display: "flex", alignItems: "center", padding: "0 24px", fontSize: 22, boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
                {f < sent ? (f < START ? <span style={{ color: ui.text3 }}>Ask {brand.name} anything</span> : <Typed text={q} start={START} cps={CPS} focusUntil={sent} />) : <span style={{ color: ui.text3 }}>Reply…</span>}
                <div style={{ marginLeft: "auto", width: 42, height: 42, borderRadius: 99, background: f >= sent - 4 && f < sent + 4 ? ui.text : ui.subtle, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={f >= sent - 4 && f < sent + 4 ? ui.bg : ui.text3} strokeWidth="2.6" strokeLinecap="round">
                    <path d="M12 19 V5 M6 11 L12 5 L18 11" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </Window>
      </div>
    </div>
  );
};

export const chat: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: () => {
    const sent = typedEnd(DEFAULT_Q, START, CPS) + 6;
    return [
      { x: fx(700), y: fy(800), at: 0 },
      { x: fx(820), y: fy(160), at: sent + 4 },
      { x: fx(700), y: fy(380), at: sent + 46 },
    ];
  },
  cues: (_D, items) => {
    const q = items?.[0]?.title ?? DEFAULT_Q;
    const sent = typedEnd(q, START, CPS) + 6;
    return [
      { at: START, sfx: "type", len: sent - START - 6 },
      { at: sent - 3, sfx: "click" },
      { at: sent, sfx: "swipe", vol: 0.3 },
    ];
  },
  Component: Chat,
};
