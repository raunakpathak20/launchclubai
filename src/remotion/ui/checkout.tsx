import React from "react";
import { useCurrentFrame } from "remotion";
import { Button, Typed, typedEnd, useUi, Window } from "../core/kit";
import { Cursor } from "../core/Cursor";
import { Mark } from "../core/Mark";
import { EASE, tween } from "../motion";
import { useTheme } from "../theme";
import { DESK, cx, cy, fx, fy, type Shot } from "./shot";

const EMAIL = "maya@northwind.studio";
const CARD = "4242 4242 4242 4242";
const T = { email: 8, card: 34, exp: 0, pay: 0, load: 20 };
T.exp = typedEnd(CARD, T.card, 34) + 3;
T.pay = typedEnd("12 / 28   123", T.exp, 30) + 14;

const Field: React.FC<{ label?: string; y: number; h?: number; children: React.ReactNode; focus?: boolean }> = ({ label, y, h = 54, children, focus }) => {
  const ui = useUi();
  return (
    <div style={{ position: "absolute", left: 720, top: y, width: 620 }}>
      {label ? <div style={{ fontSize: 15, fontWeight: 500, color: ui.text2, marginBottom: 8 }}>{label}</div> : null}
      <div
        style={{
          height: h,
          borderRadius: 10,
          border: `1px solid ${focus ? ui.accent : ui.border}`,
          boxShadow: focus ? `0 0 0 3px ${ui.dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)"}` : "0 1px 2px rgba(0,0,0,0.04)",
          background: ui.surface,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          fontSize: 19,
          overflow: "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
};

const Checkout: React.FC = () => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand } = useTheme();
  const cur = brand.currency ?? "$";
  const digits = Math.floor(((f - T.card) / 30) * 34);
  const cardFocus = f >= T.card - 6 && f < T.pay - 8;
  const success = f >= T.pay + 4 + T.load;
  const sp = tween(f, [T.pay + 4 + T.load, T.pay + T.load + 24], [0, 1], EASE.expoOut);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title={`checkout.${brand.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}`}>
          {/* Order summary */}
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 620, background: ui.subtle, borderRight: `1px solid ${ui.border}`, padding: "64px 72px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontWeight: 600, fontSize: 19 }}>
              <Mark size={26} color={ui.text} /> Northwind Studio
            </div>
            <div style={{ marginTop: 64, color: ui.text2, fontSize: 18 }}>Subscribe to Pro</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 8 }}>
              <span style={{ fontSize: 56, fontWeight: 650, letterSpacing: "-0.04em" }}>{cur}49.00</span>
              <span style={{ color: ui.text2, fontSize: 18, lineHeight: 1.2 }}>per
                <br />
                month
              </span>
            </div>
            <div style={{ marginTop: 56, display: "flex", flexDirection: "column", gap: 20, fontSize: 18 }}>
              {[
                ["Pro plan", "Billed monthly", `${cur}49.00`],
                ["Tax", "", `${cur}0.00`],
              ].map(([a, b, c]) => (
                <div key={a} style={{ display: "flex", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{a}</div>
                    {b ? <div style={{ color: ui.text3, fontSize: 15, marginTop: 4 }}>{b}</div> : null}
                  </div>
                  <div>{c}</div>
                </div>
              ))}
              <div style={{ height: 1, background: ui.border }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                <span>Total due today</span>
                <span>{cur}49.00</span>
              </div>
            </div>
          </div>
          {/* Payment form */}
          <div style={{ position: "absolute", left: 720, top: 64, fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em" }}>Pay with card</div>
          <Field label="Email" y={124} focus={f >= T.email - 6 && f < T.card - 8}>
            <div style={{ padding: "0 16px" }}>
              <Typed text={EMAIL} start={T.email} cps={28} focusUntil={T.card - 8} />
            </div>
          </Field>
          <Field label="Card information" y={236} h={108} focus={cardFocus}>
            <div style={{ height: 54, display: "flex", alignItems: "center", padding: "0 16px", borderBottom: `1px solid ${ui.border}`, justifyContent: "space-between" }}>
              {f < T.card ? <span style={{ color: ui.text3 }}>1234 1234 1234 1234</span> : <Typed text={CARD} start={T.card} cps={34} focusUntil={T.exp - 2} />}
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  fontStyle: "italic",
                  letterSpacing: "0.02em",
                  padding: "4px 8px",
                  borderRadius: 5,
                  border: `1px solid ${ui.border}`,
                  color: ui.text,
                  opacity: digits >= 4 ? 1 : 0.25,
                  transform: `scale(${digits >= 4 ? 1 : 0.92})`,
                }}
              >
                VISA
              </span>
            </div>
            <div style={{ height: 54, display: "flex" }}>
              <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 16px", borderRight: `1px solid ${ui.border}` }}>
                {f < T.exp ? <span style={{ color: ui.text3 }}>MM / YY</span> : <Typed text="12 / 28" start={T.exp} cps={30} focusUntil={T.exp + 9} />}
              </div>
              <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 16px" }}>
                {f < T.exp + 9 ? <span style={{ color: ui.text3 }}>CVC</span> : <Typed text="123" start={T.exp + 9} cps={30} focusUntil={T.pay - 8} />}
              </div>
            </div>
          </Field>
          <Field label="Name on card" y={402}>
            <div style={{ padding: "0 16px" }}>{f > T.exp + 14 ? "Maya Chen" : <span style={{ color: ui.text3 }}>Full name</span>}</div>
          </Field>
          <div style={{ position: "absolute", left: 720, top: 520, width: 620 }}>
            <Button label={`Pay ${cur}49.00`} pressAt={T.pay} loadFor={T.load} successLabel="Payment complete" h={58} size={19} />
          </div>
          <div style={{ position: "absolute", left: 720, top: 600, width: 620, textAlign: "center", color: ui.text3, fontSize: 14 }}>
            Powered by <b style={{ color: ui.text2 }}>{brand.name}</b>
          </div>
          {/* Success overlay on summary */}
          {success ? (
            <div style={{ position: "absolute", left: 72, bottom: 64, display: "flex", alignItems: "center", gap: 12, opacity: sp, transform: `translateY(${(1 - sp) * 12}px)`, fontSize: 17, color: ui.success, fontWeight: 600 }}>
              Receipt sent to {EMAIL}
            </div>
          ) : null}
        </Window>
      </div>
      <Cursor
        showAt={2}
        keys={[
          { at: 0, x: 1720, y: 1180 },
          { at: T.email - 4, x: cx(900), y: cy(178) },
          { at: T.email - 2, x: cx(900), y: cy(178), click: true },
          { at: T.card - 4, x: cx(880), y: cy(290) },
          { at: T.card - 2, x: cx(880), y: cy(290), click: true },
          { at: T.pay - 10, x: cx(1060), y: cy(548) },
          { at: T.pay, x: cx(1060), y: cy(548), click: true },
          { at: T.pay + 60, x: cx(1110), y: cy(640) },
        ]}
      />
    </div>
  );
};

export const checkout: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: () => [
    { x: fx(1000), y: fy(220), at: 0 },
    { x: fx(1000), y: fy(300), at: T.card },
    { x: fx(960), y: fy(520), at: T.pay - 6 },
  ],
  cues: () => [
    { at: T.email - 2, sfx: "click" },
    { at: T.email, sfx: "type", len: typedEnd(EMAIL, T.email, 28) - T.email },
    { at: T.card - 2, sfx: "click" },
    { at: T.card, sfx: "type", len: T.pay - 14 - T.card },
    { at: T.pay, sfx: "click" },
    { at: T.pay + 4 + T.load, sfx: "success" },
  ],
  Component: Checkout,
};
