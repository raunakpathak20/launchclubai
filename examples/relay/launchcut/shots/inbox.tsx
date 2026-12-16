/**
 * Inbox: every channel in one list, sorted by urgency. A new urgent email lands at the top with its SLA
 * timer running, the count ticks up, and the cursor goes straight to it.
 */
import React from "react";
import { useCurrentFrame } from "remotion";
import { Browser, Cursor, Highlight, appear, p01, bx, by, fx, fy, defineShot } from "launchcut/kit";
import { Avatar, C, CONVS, Chip, FONT, Icon, PATHS, Sidebar } from "./_relay";

const T = { rows: 6, arrive: 54, hover: 92, end: 165 };
const ROW_H = 118, TOP = 150;

const Row: React.FC<{ c: (typeof CONVS)[number]; y: number; style?: React.CSSProperties; active?: boolean }> = ({ c, y, style, active }) => (
  <div style={{ position: "absolute", left: 36, right: 36, top: y, height: ROW_H - 10, display: "flex", gap: 14, padding: "16px 18px", background: "#fff", border: `1px solid ${active ? C.accent : C.line}`, borderRadius: 14, boxShadow: active ? `0 0 0 3px ${C.soft}` : "none", ...style }}>
    <Avatar name={c.customer} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", gap: 6, fontSize: 14.5 }}>
        <b>{c.customer}</b>
        <span style={{ color: C.muted }}>· {c.company}</span>
        <span style={{ marginLeft: "auto", fontSize: 13, color: C.accent, fontWeight: 600 }}>{c.waiting}</span>
      </div>
      <div style={{ fontWeight: 600, fontSize: 15, marginTop: 3 }}>{c.subject}</div>
      <div style={{ color: C.muted, fontSize: 14, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.preview}</div>
      <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
        <Chip tone={c.priority === "Urgent" ? "urgent" : c.priority === "High" ? "high" : undefined}>{c.priority}</Chip>
        <Chip>{c.channel}</Chip>
        <Chip>{c.tag}</Chip>
      </div>
    </div>
  </div>
);

const Inbox: React.FC = () => {
  const f = useCurrentFrame();
  const arrive = p01(f, T.arrive, 20);
  const rest = CONVS.slice(1);
  return (
    <>
      <Browser url="app.relay.so/inbox" background={C.bg} font={FONT}>
        <div style={{ position: "absolute", inset: 0, color: C.text, fontFamily: FONT }}>
          <Sidebar on="inbox" count={f >= T.arrive + 8 ? 6 : 5} />
          <div style={{ position: "absolute", left: 248, top: 0, right: 0, bottom: 0 }}>
            <div style={{ position: "absolute", left: 36, right: 36, top: 28, display: "flex", alignItems: "center", gap: 16, ...appear(f, 0) }}>
              <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.025em" }}>Inbox</div>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center", border: `1px solid ${C.line}`, background: "#fff", borderRadius: 10, padding: "9px 14px", color: C.muted, fontSize: 14, width: 320 }}>
                <Icon d={PATHS.search} size={16} /> Search conversations
              </div>
            </div>
            <div style={{ position: "absolute", left: 36, top: 92, display: "flex", gap: 8, ...appear(f, 3) }}>
              {[`Open · ${f >= T.arrive + 8 ? 6 : 5}`, "Waiting on customer · 4", "Done today · 128"].map((t, i) => (
                <span key={t} style={{ fontSize: 13.5, border: `1px solid ${i === 0 ? C.text : C.line}`, background: i === 0 ? C.text : "#fff", color: i === 0 ? "#fff" : C.muted, borderRadius: 99, padding: "6px 12px" }}>{t}</span>
              ))}
            </div>
            {/* the existing rows, pushed down as the new one arrives */}
            {rest.map((c, i) => (
              <Row key={c.id} c={c} y={TOP + (i + arrive) * ROW_H} style={appear(f, T.rows + i * 4, 18)} />
            ))}
            {/* the new urgent email */}
            <Row c={CONVS[0]} y={TOP} active={f >= T.hover} style={{ opacity: arrive, transform: `translateY(${(1 - arrive) * -24}px) scale(${0.98 + 0.02 * arrive})` }} />
            <Highlight x={36} y={TOP} w={1192 - 72} h={ROW_H - 10} at={T.arrive + 14} until={T.hover} color={C.accent} radius={14} />
          </div>
        </div>
      </Browser>
      <Cursor showAt={T.arrive + 10} keys={[{ at: T.arrive + 10, x: bx(1100), y: by(640) }, { at: T.hover, x: bx(760), y: by(TOP + 40) }, { at: T.hover + 6, x: bx(760), y: by(TOP + 40), click: true }]} />
    </>
  );
};

export default defineShot({
  frames: T.end,
  focus: [
    { x: fx(700), y: fy(360), at: 0 },
    { x: fx(640), y: fy(TOP + 60), at: T.arrive - 6 },
  ],
  cues: [{ at: T.arrive + 2, sfx: "pop" }, { at: T.hover + 6, sfx: "click" }],
  Component: Inbox,
});
