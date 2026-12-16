/** Analytics: first response time, CSAT and resolutions, from src/seed.ts STATS. The week climbs to today's 128. */
import React from "react";
import { useCurrentFrame } from "remotion";
import { Browser, CountUp, Highlight, appear, p01, fx, fy, defineShot, EASE } from "launchcut/kit";
import { C, FONT, Sidebar } from "./_relay";

const WEEK = [62, 74, 81, 69, 92, 104, 128];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CARDS = [
  ["First response", "4m 12s", "−38% vs last week"],
  ["CSAT", "96%", "+4 pts"],
  ["Resolved today", "128", "+23%"],
  ["Replies drafted by AI", "71%", "of all replies"],
] as const;
const T = { cards: 8, count: 14, bars: 40, mark: 96, end: 160 };

const Analytics: React.FC = () => {
  const f = useCurrentFrame();
  const max = Math.max(...WEEK);
  return (
    <Browser url="app.relay.so/analytics" background={C.bg} font={FONT}>
      <div style={{ position: "absolute", inset: 0, color: C.text, fontFamily: FONT }}>
        <Sidebar on="analytics" />
        <div style={{ position: "absolute", left: 248, top: 0, right: 0, bottom: 0, padding: "28px 36px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, ...appear(f, 0) }}>
            <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.025em" }}>Analytics</div>
            <span style={{ fontSize: 13.5, border: `1px solid ${C.line}`, background: "#fff", borderRadius: 99, padding: "6px 12px", color: C.muted }}>Last 7 days</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginTop: 22 }}>
            {CARDS.map(([k, v, d], i) => (
              <div key={k} style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: 20, ...appear(f, T.cards + i * 4, 16) }}>
                <div style={{ color: C.muted, fontSize: 13.5 }}>{k}</div>
                <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: "-0.03em", margin: "8px 0 4px" }}>
                  {i === 0 ? (f < T.count + 20 ? "—" : v) : <CountUp value={v} start={T.count + i * 4} dur={34} />}
                </div>
                <div style={{ fontSize: 13, color: C.green, fontWeight: 600 }}>{d}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: 22, height: 520, ...appear(f, T.cards + 10, 16) }}>
            <div style={{ display: "flex", gap: 10, alignItems: "baseline" }}><b>Conversations resolved</b><span style={{ color: C.muted, fontSize: 13.5 }}>per day</span></div>
            <div style={{ display: "flex", gap: 18, height: 380, alignItems: "flex-end", marginTop: 44 }}>
              {WEEK.map((v, i) => {
                const k = p01(f, T.bars + i * 5, 22, EASE.expoOut);
                return (
                  <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, height: "100%", justifyContent: "flex-end" }}>
                    <div style={{ width: "100%", height: `${(v / max) * 100 * k}%`, background: i === 6 ? `linear-gradient(180deg, #FF7A5C, ${C.accent})` : "#FFD3C7", borderRadius: "8px 8px 4px 4px", position: "relative" }}>
                      <span style={{ position: "absolute", top: -24, left: 0, right: 0, textAlign: "center", fontSize: 14, fontWeight: 650, opacity: k }}>{Math.round(v * k)}</span>
                    </div>
                    <div style={{ color: C.muted, fontSize: 13.5 }}>{DAYS[i]}</div>
                  </div>
                );
              })}
            </div>
          </div>
          {/* the first card's box, in this column's coordinates */}
          <Highlight x={36} y={98} w={(1192 - 72 - 42) / 4} h={128} at={T.mark} color={C.accent} radius={14} />
        </div>
      </div>
    </Browser>
  );
};

export default defineShot({
  frames: T.end,
  focus: [
    { x: fx(720), y: fy(200), at: 0 },
    { x: fx(860), y: fy(500), at: T.bars - 6, zoom: 1.2 },
    { x: fx(420), y: fy(170), at: T.mark - 8 },
  ],
  cues: [{ at: T.bars + 30, sfx: "pop", vol: 0.4 }, { at: T.mark, sfx: "success", vol: 0.5 }],
  Component: Analytics,
});
