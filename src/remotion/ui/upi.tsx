import React from "react";
import { useCurrentFrame } from "remotion";
import { CheckDraw, useUi } from "../core/kit";
import { EASE, tween } from "../motion";
import { useTheme } from "../theme";
import type { Shot } from "./shot";

/** Phone UPI flow: amount → choose bank → PIN → success. Stage is portrait. */
const ST = { w: 1200, h: 1500 };
const PH = { w: 560, h: 1160, x: 320, y: 170 };
const AMOUNT_KEYS = ["2", "4", "9", "9"];
const T = { keys: 8, pay: 40, bank: 56, proceed: 68, pin: 76, ok: 108 };

const Tap: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const f = useCurrentFrame();
  const d = f - at;
  if (d < -4 || d > 14) return null;
  const p = tween(d, [-4, 14], [0, 1]);
  const s = d < 0 ? 0.8 : 1 + p * 0.5;
  return (
    <div
      style={{
        position: "absolute",
        left: x - 34,
        top: y - 34,
        width: 68,
        height: 68,
        borderRadius: 99,
        background: `rgba(30,30,35,${d < 2 ? 0.22 : 0.22 * (1 - p)})`,
        border: "2px solid rgba(255,255,255,0.7)",
        transform: `scale(${s})`,
        pointerEvents: "none",
        zIndex: 20,
      }}
    />
  );
};

const Upi: React.FC = () => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand, font } = useTheme();
  const accent = brand.accent;
  const ink = brand.ink;
  const typedN = Math.min(4, Math.max(0, Math.floor((f - T.keys) / 6) + 1));
  const amt = AMOUNT_KEYS.slice(0, f < T.keys ? 0 : typedN).join("");
  const amtFmt = amt ? Number(amt).toLocaleString("en-IN") : "0";
  const sheet = tween(f, [T.pay + 2, T.pay + 16], [0, 1], EASE.expoOut) * (1 - tween(f, [T.pin - 4, T.pin + 6], [0, 1], EASE.in));
  const pinScreen = f >= T.pin;
  const pinN = Math.min(6, Math.max(0, Math.floor((f - T.pin - 6) / 3.5)));
  const ok = f >= T.ok;
  const okP = tween(f, [T.ok, T.ok + 18], [0, 1], EASE.expoOut);
  const kx = (i: number) => PH.x + 40 + (i % 3) * 160 + 80;
  const ky = (i: number) => PH.y + 720 + Math.floor(i / 3) * 96 + 44;
  const keyIndex = (k: string) => (k === "0" ? 10 : Number(k) - 1);
  const pressedKey = (() => {
    for (let i = 0; i < 4; i++) {
      const at = T.keys + i * 6;
      if (f >= at && f < at + 5) return keyIndex(AMOUNT_KEYS[i]);
    }
    return -1;
  })();

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: font }}>
      {/* Phone body */}
      <div
        style={{
          position: "absolute",
          left: PH.x - 14,
          top: PH.y - 14,
          width: PH.w + 28,
          height: PH.h + 28,
          borderRadius: 84,
          background: "#141416",
          boxShadow: "0 2px 0 rgba(255,255,255,0.08) inset, 0 30px 60px rgba(0,0,0,0.25), 0 80px 120px rgba(0,0,0,0.18)",
        }}
      />
      <div style={{ position: "absolute", left: PH.x, top: PH.y, width: PH.w, height: PH.h, borderRadius: 72, overflow: "hidden", background: "#ffffff", color: "#111" }}>
        {/* status bar */}
        <div style={{ height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 44px", fontSize: 19, fontWeight: 600 }}>
          <span>9:41</span>
          <span style={{ width: 120, height: 34, borderRadius: 20, background: "#000", position: "absolute", left: "50%", top: 14, transform: "translateX(-50%)" }} />
          <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 14 }}>5G</span>
            <span style={{ width: 28, height: 13, border: "2px solid #111", borderRadius: 4, position: "relative" }}>
              <span style={{ position: "absolute", inset: 1.5, right: 6, background: "#111", borderRadius: 1 }} />
            </span>
          </span>
        </div>

        {!pinScreen && !ok ? (
          <>
            <div style={{ padding: "26px 36px 0", display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ width: 60, height: 60, borderRadius: 99, background: "#efe7da", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#6b4f2a", fontSize: 22 }}>K</div>
              <div>
                <div style={{ fontSize: 15, color: "#777" }}>Paying</div>
                <div style={{ fontSize: 22, fontWeight: 650 }}>Kettle & Co.</div>
                <div style={{ fontSize: 14, color: "#888" }}>kettleandco@{brand.name.toLowerCase()}</div>
              </div>
            </div>
            <div style={{ textAlign: "center", marginTop: 110 }}>
              <div style={{ fontSize: 108, fontWeight: 650, letterSpacing: "-0.05em", fontVariantNumeric: "tabular-nums" }}>
                <span style={{ fontSize: 64, verticalAlign: 28, marginRight: 6, color: amt ? "#111" : "#bbb" }}>₹</span>
                <span style={{ color: amt ? "#111" : "#bbb" }}>{amtFmt}</span>
              </div>
              <div style={{ display: "inline-block", marginTop: 10, padding: "8px 16px", borderRadius: 99, background: "#f3f3f1", color: "#666", fontSize: 16 }}>Add a note</div>
            </div>
            {/* keypad */}
            <div style={{ position: "absolute", left: 40, top: 720, width: 480, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", rowGap: 8 }}>
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].map((k, i) => (
                <div key={k} style={{ height: 88, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 500, borderRadius: 18, background: pressedKey === i ? "#ececea" : "transparent" }}>
                  {k}
                </div>
              ))}
            </div>
            <div style={{ position: "absolute", left: 36, right: 36, bottom: 40, height: 76, borderRadius: 20, background: amt.length === 4 ? ink : "#d9d9d6", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 650, transform: `scale(${f >= T.pay && f < T.pay + 6 ? 0.98 : 1})` }}>
              Pay ₹{amtFmt}
            </div>
            {/* bottom sheet */}
            <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${0.35 * sheet})`, pointerEvents: "none" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 560, background: "#fff", borderRadius: "36px 36px 0 0", transform: `translateY(${(1 - sheet) * 100}%)`, padding: "18px 36px" }}>
              <div style={{ width: 54, height: 6, borderRadius: 9, background: "#ddd", margin: "0 auto 26px" }} />
              <div style={{ fontSize: 24, fontWeight: 650 }}>Pay ₹2,499 using</div>
              <div style={{ fontSize: 15, color: "#888", marginTop: 4 }}>UPI · secured by {brand.name}</div>
              {[
                ["HDFC Bank", "Savings •• 4521"],
                ["State Bank of India", "Savings •• 0932"],
                ["ICICI Bank", "Current •• 7710"],
              ].map(([b, a], i) => {
                const sel = i === 0 && f >= T.bank;
                return (
                  <div key={b} style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 18px", marginTop: 14, borderRadius: 16, border: `2px solid ${sel ? ink : "#ececea"}` }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: ["#e9eefb", "#e8f3fb", "#fbeee6"][i], display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: ["#2b4ea2", "#1d6fa5", "#b5532b"][i] }}>
                      {b[0]}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 18 }}>{b}</div>
                      <div style={{ color: "#888", fontSize: 14 }}>{a}</div>
                    </div>
                    <div style={{ width: 24, height: 24, borderRadius: 99, border: `2px solid ${sel ? ink : "#ccc"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {sel ? <div style={{ width: 12, height: 12, borderRadius: 99, background: ink }} /> : null}
                    </div>
                  </div>
                );
              })}
              <div style={{ marginTop: 22, height: 70, borderRadius: 18, background: accent, color: brand.onAccent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 21, transform: `scale(${f >= T.proceed && f < T.proceed + 6 ? 0.98 : 1})` }}>
                Proceed to pay
              </div>
            </div>
          </>
        ) : null}

        {pinScreen && !ok ? (
          <div style={{ padding: "70px 40px", textAlign: "center" }}>
            <div style={{ fontSize: 16, color: "#888" }}>HDFC Bank •• 4521</div>
            <div style={{ fontSize: 26, fontWeight: 650, marginTop: 10 }}>Enter UPI PIN</div>
            <div style={{ display: "flex", gap: 22, justifyContent: "center", marginTop: 64 }}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} style={{ width: 22, height: 22, borderRadius: 99, border: "2px solid #111", background: i < pinN ? "#111" : "transparent", transform: `scale(${i === pinN - 1 ? 1.15 : 1})` }} />
              ))}
            </div>
            <div style={{ marginTop: 90, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", rowGap: 10 }}>
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) => (
                <div key={i} style={{ height: 88, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 500, borderRadius: 18, background: Math.floor((f - T.pin - 6) / 3.5) % 7 === i % 7 && pinN < 6 && f > T.pin + 6 ? "#efefed" : "transparent" }}>
                  {k}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {ok ? (
          <div style={{ position: "absolute", inset: 0, background: ink, color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24 }}>
            <div style={{ transform: `scale(${0.7 + 0.3 * okP})` }}>
              <CheckDraw size={150} color={ink} circle={accent} progress={okP} />
            </div>
            <div style={{ fontSize: 66, fontWeight: 650, letterSpacing: "-0.04em", opacity: okP, transform: `translateY(${(1 - okP) * 20}px)` }}>₹2,499</div>
            <div style={{ fontSize: 20, opacity: okP * 0.8 }}>Paid to Kettle & Co.</div>
            <div style={{ fontSize: 15, opacity: okP * 0.5, marginTop: 30 }}>UPI Ref 4012 8839 2210 · {brand.name}</div>
          </div>
        ) : null}
      </div>
      {/* finger taps */}
      {AMOUNT_KEYS.map((k, i) => (
        <Tap key={i} x={kx(keyIndex(k))} y={ky(keyIndex(k))} at={T.keys + i * 6} />
      ))}
      <Tap x={PH.x + PH.w / 2} y={PH.y + PH.h - 78} at={T.pay} />
      <Tap x={PH.x + PH.w / 2} y={PH.y + PH.h - 560 + 196} at={T.bank} />
      <Tap x={PH.x + PH.w / 2} y={PH.y + PH.h - 76} at={T.proceed} />
      {ui ? null : null}
    </div>
  );
};

export const upi: Shot = {
  stage: ST,
  focus: () => [
    { x: 0.5, y: (PH.y + 330) / ST.h, at: 0 },
    { x: 0.5, y: (PH.y + 820) / ST.h, at: T.pay + 6 },
    { x: 0.5, y: (PH.y + 560) / ST.h, at: T.ok - 6 },
  ],
  cues: () => [
    ...AMOUNT_KEYS.map((_, i) => ({ at: T.keys + i * 6, sfx: "tap" as const, vol: 0.6 })),
    { at: T.pay, sfx: "tap" },
    { at: T.pay + 2, sfx: "swipe", vol: 0.4 },
    { at: T.bank, sfx: "tap" },
    { at: T.proceed, sfx: "tap" },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ at: T.pin + 6 + i * 3.5, sfx: "tap" as const, vol: 0.4 })),
    { at: T.ok, sfx: "success" },
  ],
  Component: Upi,
};
