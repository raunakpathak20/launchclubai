import React from "react";
import { useCurrentFrame } from "remotion";
import { useUi, Window } from "../core/kit";
import { EASE, tween } from "../motion";
import { MONO, useTheme } from "../theme";
import type { Item } from "../types";
import { DESK, fx, fy, type Shot } from "./shot";

const DEFAULT: Item[] = [
  { title: "Graduate-level reasoning", value: "88.4" },
  { title: "Competition math", value: "93.1" },
  { title: "Real-world coding", value: "79.6" },
  { title: "Long-context retrieval", value: "96.2" },
];

const Bench: React.FC<{ D: number; items?: Item[] }> = ({ items }) => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand } = useTheme();
  const rows = (items?.length ? items : DEFAULT).slice(0, 4);
  const models = [`${brand.name} 2`, `${brand.name} 1.5`, "Baseline"];
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title="Model card">
          <div style={{ position: "absolute", inset: 0, padding: "48px 64px" }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontFamily: MONO, fontSize: 15, color: ui.text3, letterSpacing: "0.02em" }}>EVALUATIONS · PASS@1</div>
                <div style={{ fontSize: 40, fontWeight: 650, letterSpacing: "-0.035em", marginTop: 8 }}>{models[0]} benchmarks</div>
              </div>
              <div style={{ display: "flex", gap: 22, fontSize: 15, color: ui.text2 }}>
                {models.map((m, i) => (
                  <span key={m} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: i === 0 ? ui.text : i === 1 ? ui.text3 : ui.border }} />
                    {m}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ marginTop: 44, display: "flex", flexDirection: "column", gap: 36 }}>
              {rows.map((r, ri) => {
                const top = parseFloat(r.value ?? "80");
                const vals = [top, top * 0.86, top * 0.71];
                return (
                  <div key={r.title}>
                    <div style={{ fontSize: 18, fontWeight: 550, marginBottom: 12 }}>{r.title}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                      {vals.map((v, mi) => {
                        const s = 8 + ri * 7 + mi * 3;
                        const p = tween(f, [s, s + 34], [0, 1], EASE.expoOut);
                        return (
                          <div key={mi} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                            <div style={{ height: mi === 0 ? 22 : 14, width: `${(v / 100) * 82 * p}%`, borderRadius: 4, background: mi === 0 ? ui.text : mi === 1 ? ui.text3 : ui.border }} />
                            <span style={{ fontFamily: MONO, fontSize: mi === 0 ? 18 : 14, fontWeight: mi === 0 ? 600 : 400, color: mi === 0 ? ui.text : ui.text3, opacity: p, fontVariantNumeric: "tabular-nums" }}>{(v * p).toFixed(1)}</span>
                          </div>
                        );
                      })}
                    </div>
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

export const benchmark: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: () => [
    { x: fx(520), y: fy(250), at: 0 },
    { x: fx(700), y: fy(560), at: 40 },
  ],
  cues: () => [0, 1, 2, 3].map((i) => ({ at: 8 + i * 7, sfx: "pop" as const, vol: 0.18 })),
  Component: Bench,
};
