import React from "react";
import { useCurrentFrame } from "remotion";
import { CountUp, Pill, useAppear, useUi, Window } from "../core/kit";
import { Cursor } from "../core/Cursor";
import { Mark } from "../core/Mark";
import { EASE, tween } from "../motion";
import { alpha, useTheme } from "../theme";
import { DESK, cx, cy, fx, fy, type Shot } from "./shot";

const SWITCH = 78;
const A = [12, 18, 15, 24, 22, 31, 28, 36, 34, 45, 41, 52, 49, 58, 64, 61, 72, 70, 81, 86];
const B = [20, 22, 27, 26, 33, 38, 36, 44, 49, 47, 55, 60, 58, 66, 71, 74, 79, 84, 88, 96];

const path = (vals: number[], w: number, h: number) => {
  const max = 100;
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, h - (v / max) * h] as const);
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
  }
  return { d, pts };
};

const Dashboard: React.FC = () => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand } = useTheme();
  const cur = brand.currency ?? "$";
  const morph = tween(f, [SWITCH + 2, SWITCH + 26], [0, 1], EASE.quintInOut);
  const vals = A.map((a, i) => a + (B[i] - a) * morph);
  const W = 780;
  const H = 300;
  const { d, pts } = path(vals, W, H);
  const draw = tween(f, [6, 52], [0, 1], EASE.cubicInOut);
  const hoverI = Math.round(tween(f, [40, SWITCH - 10], [6, 15], EASE.cubicInOut));
  const hp = pts[Math.min(pts.length - 1, Math.max(0, f > SWITCH + 30 ? 18 : hoverI))];
  const showHover = f > 40 && f < SWITCH - 4;
  const nav = ["Home", "Payments", "Balances", "Customers", "Products", "Reports"];
  const rows = [
    ["Lumio Labs", `${cur}2,400.00`, "success"],
    ["Archer & Co", `${cur}189.00`, "success"],
    ["Fieldnote", `${cur}49.00`, "warn"],
    ["Mono Studio", `${cur}1,250.00`, "success"],
    ["Kite Health", `${cur}640.00`, "success"],
  ] as const;
  const appear = [0, 1, 2, 3, 4].map((i) => useAppear(30 + i * 5, 14));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title={`dashboard.${brand.url.replace(/^https?:\/\//, "")}`}>
          <div style={{ position: "absolute", inset: 0, display: "flex" }}>
            <div style={{ width: 250, borderRight: `1px solid ${ui.border}`, padding: "28px 18px", display: "flex", flexDirection: "column", gap: 4, background: ui.dark ? "#101012" : "#fbfbfa" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 650, fontSize: 19, padding: "0 10px 26px" }}>
                <Mark size={24} color={ui.text} /> {brand.name}
              </div>
              {nav.map((n, i) => (
                <div key={n} style={{ padding: "10px 12px", borderRadius: 8, fontSize: 16, fontWeight: i === 0 ? 600 : 500, color: i === 0 ? ui.text : ui.text2, background: i === 0 ? ui.subtle : undefined }}>
                  {n}
                </div>
              ))}
            </div>
            <div style={{ flex: 1, padding: "34px 44px", display: "flex", gap: 40 }}>
              <div style={{ width: 800 }}>
                <div style={{ fontSize: 15, color: ui.text2, fontWeight: 500 }}>Gross volume</div>
                <div style={{ fontSize: 58, fontWeight: 650, letterSpacing: "-0.04em", marginTop: 6 }}>
                  <CountUp value={f > SWITCH + 4 ? `${cur}1,284,920.40` : `${cur}184,920.40`} start={f > SWITCH + 4 ? SWITCH + 4 : 4} dur={f > SWITCH + 4 ? 26 : 40} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, fontSize: 15 }}>
                  <span style={{ color: ui.success, fontWeight: 600 }}>+{f > SWITCH + 4 ? "32.8" : "18.2"}%</span>
                  <span style={{ color: ui.text3 }}>vs previous period</span>
                </div>
                <div style={{ display: "flex", gap: 4, marginTop: 26, padding: 4, background: ui.subtle, borderRadius: 9, width: "fit-content" }}>
                  {["Today", "7D", "30D", "12M"].map((p) => {
                    const on = f > SWITCH ? p === "30D" : p === "7D";
                    return (
                      <div key={p} style={{ padding: "7px 14px", borderRadius: 7, fontSize: 14, fontWeight: 600, background: on ? ui.surface : "transparent", color: on ? ui.text : ui.text2, boxShadow: on ? "0 1px 2px rgba(0,0,0,0.1)" : undefined }}>
                        {p}
                      </div>
                    );
                  })}
                </div>
                <div style={{ position: "relative", marginTop: 34, height: H }}>
                  <svg width={W} height={H} style={{ overflow: "visible" }}>
                    {[0.25, 0.5, 0.75, 1].map((g) => (
                      <line key={g} x1={0} x2={W} y1={H * g} y2={H * g} stroke={ui.border} strokeDasharray="3 5" />
                    ))}
                    <defs>
                      <clipPath id="dashclip">
                        <rect x={0} y={-20} width={W * draw} height={H + 40} />
                      </clipPath>
                    </defs>
                    <g clipPath="url(#dashclip)">
                      <path d={`${d} L ${W} ${H} L 0 ${H} Z`} fill={alpha(brand.accent, ui.dark ? 0.14 : 0.08)} />
                      <path d={d} fill="none" stroke={ui.accent} strokeWidth={3} strokeLinecap="round" />
                    </g>
                    {showHover ? (
                      <g>
                        <line x1={hp[0]} x2={hp[0]} y1={0} y2={H} stroke={ui.text3} strokeDasharray="2 3" />
                        <circle cx={hp[0]} cy={hp[1]} r={6} fill={ui.surface} stroke={ui.accent} strokeWidth={3} />
                      </g>
                    ) : null}
                  </svg>
                  {showHover ? (
                    <div style={{ position: "absolute", left: hp[0] + 14, top: hp[1] - 64, padding: "8px 12px", borderRadius: 8, background: ui.dark ? "#222226" : "#111214", color: "#fff", fontSize: 14, whiteSpace: "nowrap" }}>
                      <div style={{ opacity: 0.6, fontSize: 12 }}>Mar {hoverI + 4}</div>
                      <b>
                        {cur}
                        {(vals[hoverI] * 184.2).toLocaleString("en-US", { maximumFractionDigits: 0 })}
                      </b>
                    </div>
                  ) : null}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 18 }}>Recent payments</div>
                {rows.map(([n, amt, st], i) => (
                  <div key={n} style={{ ...appear[i], display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 0", borderBottom: `1px solid ${ui.border}`, fontSize: 16 }}>
                    <div>
                      <div style={{ fontWeight: 550 }}>{n}</div>
                      <div style={{ color: ui.text3, fontSize: 13, marginTop: 3 }}>{["Visa •• 4242", "Mastercard •• 8812", "Amex •• 1005", "Visa •• 3011", "Link"][i]}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{amt}</div>
                      <div style={{ marginTop: 4 }}>
                        <Pill tone={st} size={12}>
                          {st === "success" ? "Succeeded" : "Pending"}
                        </Pill>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Window>
      </div>
      <Cursor
        showAt={34}
        keys={[
          { at: 34, x: cx(250 + 44 + 200), y: cy(560) },
          { at: 44, x: cx(250 + 44 + hp[0] + 10), y: cy(34 + 260) },
          { at: SWITCH - 12, x: cx(250 + 44 + 135), y: cy(34 + 172) },
          { at: SWITCH, x: cx(250 + 44 + 135), y: cy(34 + 172), click: true },
          { at: SWITCH + 50, x: cx(250 + 44 + 420), y: cy(34 + 300) },
        ]}
      />
    </div>
  );
};

export const dashboard: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: () => [
    { x: fx(520), y: fy(130), at: 0 },
    { x: fx(700), y: fy(420), at: 44 },
    { x: fx(1180), y: fy(330), at: SWITCH + 30 },
  ],
  cues: () => [
    { at: SWITCH, sfx: "click" },
    { at: 30, sfx: "pop", vol: 0.2 },
  ],
  Component: Dashboard,
};
