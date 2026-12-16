/** Relay's design tokens and chrome, copied from src/styles.css and src/App.tsx, shared by the shots. */
import React from "react";
import { ProductImage } from "launchcut/kit";

export const C = {
  bg: "#FBFAF8", panel: "#FFFFFF", side: "#F6F4F1", line: "#ECEAE6", text: "#17171A", muted: "#75737A",
  accent: "#FF5A36", soft: "#FFF0EB", urgentBg: "#FFE6E0", urgent: "#C2341A", highBg: "#FFF3D6", high: "#9A6200", chip: "#F3F1EE", chipInk: "#5C5A60", green: "#16A34A",
};
export const FONT = "'Inter Variable', Inter, system-ui, sans-serif";

export const PATHS = {
  inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
  user: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  chart: "M3 3v18h18M18 17V9M13 17V5M8 17v-3",
  cog: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  spark: "M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM20 17v5H6.5A2.5 2.5 0 0 1 4 19.5",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
};
export const Icon: React.FC<{ d: string; size?: number; color?: string }> = ({ d, size = 18, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
export const Avatar: React.FC<{ name: string; size?: number }> = ({ name, size = 36 }) => (
  <span style={{ width: size, height: size, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontWeight: 650, fontSize: size * 0.38, background: `hsl(${hue(name)} 70% 92%)`, color: `hsl(${hue(name)} 55% 35%)` }}>
    {name.split(" ").map((x) => x[0]).join("")}
  </span>
);

export const Chip: React.FC<{ children: React.ReactNode; tone?: "urgent" | "high" }> = ({ children, tone }) => (
  <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 9px", borderRadius: 6, background: tone === "urgent" ? C.urgentBg : tone === "high" ? C.highBg : C.chip, color: tone === "urgent" ? C.urgent : tone === "high" ? C.high : C.chipInk }}>{children}</span>
);

export const TEAM = ["Maya Chen", "Leo Park", "Ana Ruiz"];

/** The left sidebar exactly as the app draws it. */
export const Sidebar: React.FC<{ on: "inbox" | "analytics"; count?: number }> = ({ on, count = 6 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 248, background: C.side, borderRight: `1px solid ${C.line}`, padding: "22px 16px", display: "flex", flexDirection: "column", gap: 22 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: 20, letterSpacing: "-0.02em", padding: "0 8px" }}>
      <ProductImage src="assets/logo.svg" style={{ width: 28, height: 28 }} /> Relay
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {([["inbox", "Inbox", PATHS.inbox, count], ["assigned", "Assigned to me", PATHS.user, 3], ["analytics", "Analytics", PATHS.chart, 0], ["settings", "Settings", PATHS.cog, 0]] as const).map(([k, label, d, n]) => (
        <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 8, fontSize: 14.5, fontWeight: 500, color: on === k ? C.text : C.muted, background: on === k ? "#fff" : "transparent", boxShadow: on === k ? `0 1px 2px rgba(0,0,0,0.05), 0 0 0 1px ${C.line}` : "none" }}>
          <Icon d={d} /> {label}
          {n ? <span style={{ marginLeft: "auto", fontSize: 12, background: C.accent, color: "#fff", borderRadius: 99, padding: "1px 8px", fontWeight: 600 }}>{n}</span> : null}
        </div>
      ))}
    </div>
    <div style={{ marginTop: "auto" }}>
      <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", color: C.muted, marginBottom: 10, fontWeight: 600 }}>Team online</div>
      {TEAM.map((t) => (
        <div key={t} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, padding: "5px 4px" }}>
          <Avatar name={t} size={26} /> {t}
          <span style={{ width: 8, height: 8, borderRadius: 99, background: "#22C55E", marginLeft: "auto" }} />
        </div>
      ))}
    </div>
  </div>
);

export const CONVS = [
  { id: "4821", customer: "Priya Nair", company: "Northwind Foods", subject: "Charged twice for the March invoice", preview: "Hi team, our card was charged twice for invoice #INV-2291 this morning…", channel: "Email", priority: "Urgent", waiting: "12m", tag: "Billing" },
  { id: "4819", customer: "Tom Becker", company: "Lumen Labs", subject: "Slack alerts stopped after workspace rename", preview: "We renamed our Slack workspace yesterday and now no alerts come through…", channel: "Chat", priority: "High", waiting: "24m", tag: "Integrations" },
  { id: "4817", customer: "Sofia Rossi", company: "Atelier Verde", subject: "Add two seats for our new hires", preview: "Could you add two more seats? Giulia and Marco start on Monday.", channel: "Email", priority: "Normal", waiting: "41m", tag: "Account" },
  { id: "4812", customer: "James Okafor", company: "Brightline", subject: "Export conversations to CSV?", preview: "Is there a way to export last quarter's conversations for our audit?", channel: "Chat", priority: "Normal", waiting: "1h", tag: "Feature request" },
  { id: "4808", customer: "Hana Sato", company: "Kumo Studio", subject: "Attachments over 10 MB fail to upload", preview: "Customers keep telling us their PDF attachments bounce…", channel: "Email", priority: "High", waiting: "1h", tag: "Bug" },
] as const;
