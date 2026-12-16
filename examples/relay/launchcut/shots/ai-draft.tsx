/**
 * Draft with AI: one click and the reply writes itself, grounded in the help article it used.
 * Send, and the conversation is done. Copy and data from src/seed.ts (conversation #4821).
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { Browser, Cursor, Spinner, Toast, appear, p01, press, bx, by, fx, fy, defineShot } from "launchcut/kit";
import { Avatar, C, CONVS, Chip, FONT, Icon, PATHS, Sidebar } from "./_relay";

const DRAFT = "Hi Priya, sorry about that! I can see two charges of $249 for INV-2291 on March 3. I've refunded the duplicate just now, and it will be back on your card in 3–5 business days. Nothing else changes on your Growth plan. — Maya";
const T = { click: 34, stream: 44, streamEnd: 0, send: 0, sent: 0, end: 225 };
T.streamEnd = T.stream + 78;
T.send = T.streamEnd + 22;
T.sent = T.send + 8;

/** Main column geometry (content px). */
const LIST_W = 340, THREAD_X = 248 + LIST_W, DETAILS_W = 268, THREAD_W = 1440 - THREAD_X - DETAILS_W;
const COMPOSER = { x: THREAD_X + 28, y: 560, w: THREAD_W - 56, h: 250 };

const Draft: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(DRAFT.length * p01(f, T.stream, T.streamEnd - T.stream, (t) => t));
  const drafting = f >= T.click && f < T.streamEnd;
  const sent = f >= T.sent;
  const bubble = p01(f, T.sent, 16);
  return (
    <>
      <Browser url="app.relay.so/c/4821" background={C.bg} font={FONT}>
        <div style={{ position: "absolute", inset: 0, color: C.text, fontFamily: FONT }}>
          <Sidebar on="inbox" />
          {/* conversation list */}
          <div style={{ position: "absolute", left: 248, top: 0, width: LIST_W, bottom: 0, borderRight: `1px solid ${C.line}`, padding: 20, display: "flex", flexDirection: "column", gap: 8 }}>
            {CONVS.map((c, i) => (
              <div key={c.id} style={{ display: "flex", gap: 12, padding: "14px 14px", background: "#fff", border: `1px solid ${i === 0 ? C.accent : C.line}`, boxShadow: i === 0 ? `0 0 0 3px ${C.soft}` : "none", borderRadius: 14, opacity: i === 0 && sent ? 0.45 : 1 }}>
                <Avatar name={c.customer} size={32} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, display: "flex", gap: 6 }}><b>{c.customer}</b><span style={{ marginLeft: "auto", color: C.accent, fontSize: 12.5, fontWeight: 600 }}>{i === 0 && sent ? "Done" : c.waiting}</span></div>
                  <div style={{ fontSize: 14, fontWeight: 600, marginTop: 3 }}>{c.subject}</div>
                </div>
              </div>
            ))}
          </div>
          {/* thread */}
          <div style={{ position: "absolute", left: THREAD_X, top: 0, width: THREAD_W, height: 96, padding: "24px 28px", borderBottom: `1px solid ${C.line}`, background: "#fff", display: "flex", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.015em" }}>Charged twice for the March invoice</div>
              <div style={{ color: C.muted, fontSize: 13.5, marginTop: 4 }}>Priya Nair · priya@northwind.co · #4821</div>
            </div>
            <Chip tone="urgent">Urgent</Chip>
          </div>
          <div style={{ position: "absolute", left: THREAD_X + 28, top: 124, width: THREAD_W - 56, display: "flex", gap: 12, ...appear(f, 2) }}>
            <Avatar name="Priya Nair" size={32} />
            <div>
              <div style={{ fontSize: 14.5 }}><b>Priya Nair</b> <span style={{ color: C.muted, fontSize: 13.5 }}>9:41 AM</span></div>
              <p style={{ margin: "6px 0 0", fontSize: 15.5, lineHeight: 1.55 }}>Hi team, our card was charged twice for invoice #INV-2291 this morning. Can you refund the duplicate? We're on the Growth plan.</p>
            </div>
          </div>
          {sent ? (
            <div style={{ position: "absolute", left: THREAD_X + 28, top: 250, width: THREAD_W - 56, display: "flex", gap: 12, opacity: bubble, transform: `translateY(${(1 - bubble) * 30}px)` }}>
              <Avatar name="Maya Chen" size={32} />
              <div>
                <div style={{ fontSize: 14.5 }}><b>Maya Chen</b> <span style={{ color: C.muted, fontSize: 13.5 }}>just now</span></div>
                <p style={{ margin: "6px 0 0", fontSize: 15.5, lineHeight: 1.55, background: C.soft, padding: "12px 14px", borderRadius: 12 }}>{DRAFT}</p>
              </div>
            </div>
          ) : null}
          {/* composer */}
          <div style={{ position: "absolute", left: COMPOSER.x, top: COMPOSER.y, width: COMPOSER.w, height: COMPOSER.h, border: `1px solid ${drafting ? "#FFD6CB" : C.line}`, background: "#fff", borderRadius: 14, padding: 14, boxShadow: drafting ? `0 0 0 4px ${C.soft}, 0 8px 24px rgba(0,0,0,0.05)` : "0 8px 24px rgba(0,0,0,0.04)", opacity: 1 - p01(f, T.sent, 10), display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, color: C.chipInk, height: 22, opacity: p01(f, T.stream + 4, 12) }}>
              <Icon d={PATHS.book} size={14} /> Grounded in <b>Refunding a duplicate charge</b> <span style={{ color: C.muted }}>help.relay.so/refunds</span>
            </div>
            <div style={{ flex: 1, fontSize: 15.5, lineHeight: 1.55, marginTop: 6, color: n ? C.text : C.muted }}>
              {n ? DRAFT.slice(0, n) : "Reply to Priya…"}
              {drafting && n < DRAFT.length ? <span style={{ display: "inline-block", width: 8, height: 17, marginLeft: 2, verticalAlign: -3, borderRadius: 2, background: C.accent, opacity: 0.8 }} /> : null}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "inline-flex", gap: 8, alignItems: "center", fontWeight: 600, fontSize: 14.5, borderRadius: 10, padding: "10px 16px", background: C.soft, color: C.urgent, border: "1px solid #FFD6CB", transform: `scale(${1 - press(f, T.click) * 0.05})` }}>
                {drafting ? <Spinner size={15} color={C.urgent} /> : <Icon d={PATHS.spark} size={16} />} {drafting ? "Drafting…" : "Draft with AI"}
              </div>
              <div style={{ display: "inline-flex", gap: 8, alignItems: "center", fontWeight: 600, fontSize: 14.5, borderRadius: 10, padding: "10px 16px", background: C.accent, color: "#fff", opacity: f >= T.streamEnd ? 1 : 0.55, transform: `scale(${1 - press(f, T.send) * 0.06})`, boxShadow: f >= T.streamEnd ? "0 6px 16px rgba(255,90,54,0.35)" : "none" }}>
                <Icon d={PATHS.send} size={16} /> Send
              </div>
            </div>
          </div>
          {/* customer details */}
          <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: DETAILS_W, borderLeft: `1px solid ${C.line}`, padding: 24, background: "#fff" }}>
            <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: C.muted, fontWeight: 600, marginBottom: 12 }}>Customer</div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}><Avatar name="Priya Nair" size={44} /><div><b>Priya Nair</b><div style={{ color: C.muted, fontSize: 13.5 }}>Northwind Foods</div></div></div>
            <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 14px", fontSize: 14 }}>
              {[["Plan", "Growth · $249/mo"], ["Customer since", "Aug 2024"], ["Conversations", "14"], ["CSAT", "5.0 ★"]].map(([k, v]) => (
                <React.Fragment key={k}><span style={{ color: C.muted }}>{k}</span><span style={{ fontWeight: 550, textAlign: "right" }}>{v}</span></React.Fragment>
              ))}
            </div>
          </div>
        </div>
        <Toast text="Reply sent · moved to Done" at={T.sent + 10} />
      </Browser>
      <Cursor
        showAt={6}
        keys={[
          { at: 6, x: bx(1000), y: by(420) },
          { at: T.click, x: bx(COMPOSER.x + 80), y: by(COMPOSER.y + COMPOSER.h - 34), click: true },
          { at: T.click + 30, x: bx(COMPOSER.x + 300), y: by(COMPOSER.y + 120) },
          { at: T.send, x: bx(COMPOSER.x + COMPOSER.w - 52), y: by(COMPOSER.y + COMPOSER.h - 34), click: true },
          { at: T.send + 40, x: bx(COMPOSER.x + COMPOSER.w - 160), y: by(COMPOSER.y - 120) },
        ]}
      />
    </>
  );
};

export default defineShot({
  frames: T.end,
  focus: [
    { x: fx(THREAD_X + THREAD_W / 2), y: fy(400), at: 0 },
    { x: fx(COMPOSER.x + COMPOSER.w / 2), y: fy(COMPOSER.y + 110), at: T.click - 12 },
    { x: fx(THREAD_X + THREAD_W / 2), y: fy(330), at: T.sent - 6 },
  ],
  cues: [
    { at: T.click, sfx: "click" },
    { at: T.stream, sfx: "type", len: T.streamEnd - T.stream, vol: 0.5 },
    { at: T.send, sfx: "click" },
    { at: T.sent + 10, sfx: "success" },
  ],
  Component: Draft,
  tall: { zoom: 1.15 },
});
