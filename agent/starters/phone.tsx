/**
 * __NAME__ — a custom LaunchCut phone shot.
 * Screen: 390x844 CSS px inside <Phone>. px/py → stage px for the cursor (a finger tap here); pfx/pfy → focus points.
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { Phone, Cursor, appear, p01, press, px, py, pfx, pfy, defineShot } from "launchcut/kit";

const C = { bg: "#FFFFFF", card: "#F4F4F6", text: "#111216", muted: "#6B6F76", accent: "#5B5BF6" };
const T = { tap: 40, result: 54, end: 150 };

const Shot: React.FC = () => {
  const f = useCurrentFrame();
  const k = p01(f, T.result, 18);
  return (
    <>
      <Phone theme="light" background={C.bg}>
        <div style={{ position: "absolute", left: 20, right: 20, top: 70, color: C.text }}>
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em", ...appear(f, 2) }}>Today</div>
          {["Morning run", "Read 20 pages", "Inbox zero"].map((t, i) => (
            <div key={t} style={{ marginTop: 14, padding: 18, borderRadius: 16, background: C.card, display: "flex", alignItems: "center", gap: 12, ...appear(f, 6 + i * 4) }}>
              <span style={{ width: 26, height: 26, borderRadius: 99, border: `2px solid ${C.accent}`, background: i === 0 && f >= T.tap ? C.accent : "transparent" }} />
              <span style={{ fontSize: 17, fontWeight: 550, textDecoration: i === 0 && f >= T.result ? "line-through" : "none", color: i === 0 && f >= T.result ? C.muted : C.text }}>{t}</span>
            </div>
          ))}
          <div style={{ marginTop: 24, padding: 18, borderRadius: 16, background: C.accent, color: "#fff", opacity: k, transform: `translateY(${(1 - k) * 20}px) scale(${1 - press(f, T.tap) * 0.03})` }}>
            <div style={{ fontSize: 15, opacity: 0.8 }}>Streak</div>
            <div style={{ fontSize: 34, fontWeight: 700 }}>12 days</div>
          </div>
        </div>
      </Phone>
      <Cursor showAt={20} keys={[{ at: 20, x: px(300), y: py(420) }, { at: T.tap, x: px(52), y: py(172), click: true }, { at: T.tap + 40, x: px(250), y: py(520) }]} />
    </>
  );
};

export default defineShot({
  stage: "phone",
  frames: T.end,
  focus: [{ x: pfx(195), y: pfy(300), at: 0 }, { x: pfx(195), y: pfy(330), at: T.result - 8 }],
  cues: [{ at: T.tap, sfx: "tap" }, { at: T.result, sfx: "success" }],
  Component: Shot,
});
