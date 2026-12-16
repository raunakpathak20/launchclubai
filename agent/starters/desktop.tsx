/**
 * __NAME__ — a custom LaunchCut shot.
 * Rebuild ONE moment of the product here, from its real components: same layout, colours, radii,
 * icons, copy and realistic data. Then animate the moment: cursor travels → click/type → result appears.
 *
 * Content box: 1440x856 CSS px (inside <Browser>). bx/by → stage px for the cursor; fx/fy → focus points.
 * Every timing lives in T, so the component, the camera (focus) and the sound (cues) stay in sync.
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { Browser, Cursor, Typed, typedEnd, Toast, Highlight, appear, p01, press, bx, by, fx, fy, defineShot } from "launchcut/kit";

// Design tokens: copy them from the product (tailwind.config, CSS variables, theme file).
const C = { bg: "#FFFFFF", panel: "#F7F7F8", line: "#E7E7EA", text: "#111216", muted: "#6B6F76", accent: "#5B5BF6" };

const QUERY = "Launch checklist";
const T = { open: 0, move: 18, type: 34, submit: 0, result: 0, toast: 0, end: 165 };
T.submit = Math.round(typedEnd(QUERY, T.type, 18)) + 8;
T.result = T.submit + 14;
T.toast = T.result + 30;

const Shot: React.FC = () => {
  const f = useCurrentFrame();
  const done = f >= T.result;
  return (
    <>
      <Browser url="app.example.com/projects" theme="light" background={C.bg}>
        {/* sidebar */}
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 248, background: C.panel, borderRight: `1px solid ${C.line}`, padding: 24 }}>
          <div style={{ fontWeight: 700, fontSize: 20, color: C.text }}>Product</div>
          {["Inbox", "Projects", "Docs", "Settings"].map((n, i) => (
            <div key={n} style={{ marginTop: i ? 6 : 28, padding: "9px 12px", borderRadius: 8, fontSize: 15, color: i === 1 ? C.text : C.muted, background: i === 1 ? "#ECECEF" : "transparent" }}>{n}</div>
          ))}
        </div>
        {/* main */}
        <div style={{ position: "absolute", left: 248, top: 0, right: 0, bottom: 0, padding: "36px 48px", color: C.text }}>
          <div style={{ fontSize: 30, fontWeight: 650, letterSpacing: "-0.02em", ...appear(f, 2) }}>Projects</div>
          <div style={{ marginTop: 26, display: "flex", gap: 12, ...appear(f, 6) }}>
            <div style={{ flex: 1, height: 52, borderRadius: 10, border: `1.5px solid ${f >= T.type - 4 && f < T.submit ? C.accent : C.line}`, display: "flex", alignItems: "center", padding: "0 16px", fontSize: 18 }}>
              {f < T.type ? <span style={{ color: C.muted }}>New project name…</span> : <Typed text={QUERY} start={T.type} cps={18} focusUntil={T.submit} />}
            </div>
            <div style={{ height: 52, padding: "0 22px", borderRadius: 10, background: C.accent, color: "#fff", fontWeight: 600, fontSize: 17, display: "flex", alignItems: "center", transform: `scale(${1 - press(f, T.submit) * 0.05})` }}>Create</div>
          </div>
          {/* the payoff: the result appears, and stays long enough to read */}
          <div style={{ marginTop: 28, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
            {[QUERY, "Pricing page", "Onboarding emails"].map((t, i) => {
              const at = i === 0 ? T.result : 8 + i * 4;
              const k = p01(f, at, 16);
              return (
                <div key={t} style={{ height: 150, borderRadius: 14, border: `1px solid ${i === 0 && done ? C.accent : C.line}`, padding: 20, opacity: i === 0 ? k : 1, transform: `translateY(${(1 - k) * 14}px)`, boxShadow: i === 0 && done ? "0 10px 30px rgba(91,91,246,0.15)" : "none" }}>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{t}</div>
                  <div style={{ marginTop: 8, fontSize: 14, color: C.muted }}>{i === 0 ? "Created just now" : "Updated 2 days ago"}</div>
                </div>
              );
            })}
          </div>
          <Highlight x={0} y={106} w={360} h={150} at={T.result + 6} until={T.toast + 30} color={C.accent} radius={14} />
        </div>
        <Toast text="Project created" at={T.toast} />
      </Browser>
      {/* cursor keys are stage px: bx/by convert from content px */}
      <Cursor
        showAt={T.move - 4}
        keys={[
          { at: T.move - 4, x: bx(1100), y: by(560) },
          { at: T.type - 6, x: bx(620), y: by(128), click: true },
          { at: T.submit - 10, x: bx(1300), y: by(128) },
          { at: T.submit, x: bx(1300), y: by(128), click: true },
          { at: T.submit + 40, x: bx(1180), y: by(420) },
        ]}
      />
    </>
  );
};

export default defineShot({
  frames: T.end,
  // camera: start wide on the input, then land on the result just before it appears
  focus: [
    { x: fx(700), y: fy(160), at: 0 },
    { x: fx(520), y: fy(200), at: T.result - 10 },
  ],
  cues: [
    { at: T.type - 6, sfx: "click" },
    { at: T.type, sfx: "type", len: T.submit - T.type - 6 },
    { at: T.submit, sfx: "click" },
    { at: T.toast, sfx: "success" },
  ],
  Component: Shot,
});
