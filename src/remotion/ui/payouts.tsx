import React from "react";
import { useCurrentFrame } from "remotion";
import { Button, CheckDraw, CountUp, Pill, useAppear, useUi, Window } from "../core/kit";
import { Cursor } from "../core/Cursor";
import { Mark } from "../core/Mark";
import { EASE, tween } from "../motion";
import { useTheme } from "../theme";
import { DESK, cx, cy, fx, fy, type Shot } from "./shot";

const APPROVE = 26;
const FLIP0 = 44;
const STEP = 6;
const ROWS = [
  ["Sharma Textiles", "HDFC •• 4521", "2,40,000"],
  ["Bluefin Logistics", "ICICI •• 7710", "1,85,500"],
  ["Ananya Rao", "SBI •• 0932", "62,000"],
  ["Mehta Foods", "Axis •• 3301", "3,10,000"],
  ["Northline Media", "Kotak •• 1188", "1,48,000"],
  ["Vikram Iyer", "HDFC •• 9002", "45,000"],
  ["Coastal Packaging", "Yes •• 6630", "2,50,000"],
];
const TOAST = FLIP0 + ROWS.length * STEP + 8;

const Payouts: React.FC = () => {
  const f = useCurrentFrame();
  const ui = useUi();
  const { brand } = useTheme();
  const cur = brand.currency ?? "₹";
  const paid = Math.max(0, Math.min(ROWS.length, Math.floor((f - FLIP0) / STEP) + 1));
  const toast = tween(f, [TOAST, TOAST + 16], [0, 1], EASE.expoOut);
  const rowAppear = ROWS.map((_, i) => useAppear(4 + i * 3, 12));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title={`${brand.name.toLowerCase()} · payouts`}>
          <div style={{ position: "absolute", inset: 0, padding: "40px 56px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <Mark size={30} color={ui.text} />
                <div>
                  <div style={{ fontSize: 30, fontWeight: 650, letterSpacing: "-0.03em" }}>Bulk payout · March vendors</div>
                  <div style={{ color: ui.text2, fontSize: 16, marginTop: 4 }}>7 recipients · IMPS / NEFT</div>
                </div>
              </div>
              <div style={{ width: 210 }}>
                <Button label="Approve all" pressAt={APPROVE} loadFor={12} successLabel="Approved" h={50} size={17} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 20, marginTop: 34 }}>
              {[
                ["Total", `${cur}12,40,500`, null],
                ["Settled", null, true],
                ["Avg. time", "8 sec", null],
              ].map(([l, v, live], i) => (
                <div key={i} style={{ flex: 1, padding: "20px 24px", borderRadius: 12, border: `1px solid ${ui.border}`, background: ui.subtle }}>
                  <div style={{ color: ui.text2, fontSize: 15 }}>{l}</div>
                  <div style={{ fontSize: 34, fontWeight: 650, letterSpacing: "-0.03em", marginTop: 6, fontVariantNumeric: "tabular-nums" }}>
                    {live ? <span>{paid}/7</span> : v}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 28, border: `1px solid ${ui.border}`, borderRadius: 12, overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1.4fr 1fr 1fr", padding: "14px 24px", background: ui.subtle, color: ui.text2, fontSize: 14, fontWeight: 600 }}>
                <span>Recipient</span>
                <span>Account</span>
                <span style={{ textAlign: "right" }}>Amount</span>
                <span style={{ textAlign: "right" }}>Status</span>
              </div>
              {ROWS.map(([n, a, amt], i) => {
                const isPaid = f >= FLIP0 + i * STEP;
                const flash = tween(f, [FLIP0 + i * STEP, FLIP0 + i * STEP + 14], [1, 0]);
                return (
                  <div
                    key={n}
                    style={{
                      ...rowAppear[i],
                      display: "grid",
                      gridTemplateColumns: "2fr 1.4fr 1fr 1fr",
                      padding: "15px 24px",
                      borderTop: `1px solid ${ui.border}`,
                      alignItems: "center",
                      fontSize: 17,
                      background: isPaid && flash > 0 ? (ui.dark ? `rgba(62,207,142,${0.08 * flash})` : `rgba(15,159,110,${0.07 * flash})`) : undefined,
                    }}
                  >
                    <span style={{ fontWeight: 550 }}>{n}</span>
                    <span style={{ color: ui.text2 }}>{a}</span>
                    <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 550 }}>
                      {cur}
                      {amt}
                    </span>
                    <span style={{ textAlign: "right" }}>
                      {isPaid ? (
                        <Pill tone="success" size={13}>
                          Paid
                        </Pill>
                      ) : f >= APPROVE + 6 ? (
                        <Pill tone="warn" size={13}>
                          Processing
                        </Pill>
                      ) : (
                        <Pill tone="neutral" size={13}>
                          Scheduled
                        </Pill>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Toast */}
          <div
            style={{
              position: "absolute",
              right: 40,
              bottom: 36,
              width: 470,
              padding: "18px 20px",
              borderRadius: 14,
              background: ui.dark ? "#1d1d21" : "#111214",
              color: "#fff",
              display: "flex",
              gap: 14,
              alignItems: "center",
              opacity: toast,
              transform: `translateY(${(1 - toast) * 24}px)`,
              boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
            }}
          >
            <CheckDraw size={36} color="#111214" circle="#3ecf8e" progress={toast} />
            <div>
              <div style={{ fontWeight: 650, fontSize: 17 }}>Settlement complete</div>
              <div style={{ opacity: 0.65, fontSize: 15, marginTop: 2 }}>
                <CountUp value={`${cur}12,40,500`} start={TOAST} dur={20} indian /> credited to HDFC •• 4521
              </div>
            </div>
          </div>
        </Window>
      </div>
      <Cursor
        showAt={4}
        keys={[
          { at: 4, x: cx(1100), y: cy(700) },
          { at: APPROVE - 2, x: cx(1270), y: cy(64) },
          { at: APPROVE, x: cx(1270), y: cy(64), click: true },
          { at: APPROVE + 50, x: cx(1180), y: cy(300) },
        ]}
      />
    </div>
  );
};

export const payouts: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: () => [
    { x: fx(1050), y: fy(110), at: 0 },
    { x: fx(900), y: fy(470), at: FLIP0 + 4 },
    { x: fx(1100), y: fy(780), at: TOAST - 4 },
  ],
  cues: () => [
    { at: APPROVE, sfx: "click" },
    ...ROWS.map((_, i) => ({ at: FLIP0 + i * STEP, sfx: "pop" as const, vol: 0.22 })),
    { at: TOAST, sfx: "success" },
  ],
  Component: Payouts,
};
