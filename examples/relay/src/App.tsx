import React, { useEffect, useState } from "react";
import { CONVS, STATS, TEAM, type Conv } from "./seed";

const nav = (to: string) => {
  history.pushState(null, "", to);
  dispatchEvent(new PopStateEvent("popstate"));
};
const usePath = () => {
  const [p, set] = useState(location.pathname);
  useEffect(() => {
    const on = () => set(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  return p;
};

const Icon = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const I = {
  inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
  user: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  chart: "M3 3v18h18M18 17V9M13 17V5M8 17v-3",
  cog: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  spark: "M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM20 17v5H6.5A2.5 2.5 0 0 1 4 19.5",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
};

const initials = (n: string) => n.split(" ").map((x) => x[0]).join("");
const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
export const Avatar = ({ name, size = 36 }: { name: string; size?: number }) => (
  <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue(name)} 70% 92%)`, color: `hsl(${hue(name)} 55% 35%)` }}>{initials(name)}</span>
);

const Sidebar = ({ path }: { path: string }) => {
  const items = [
    { to: "/inbox", label: "Inbox", icon: I.inbox, count: CONVS.length },
    { to: "/assigned", label: "Assigned to me", icon: I.user, count: 3 },
    { to: "/analytics", label: "Analytics", icon: I.chart },
    { to: "/settings", label: "Settings", icon: I.cog },
  ];
  return (
    <aside className="sidebar">
      <div className="brand"><img src="/logo.svg" width={28} height={28} alt="" /> Relay</div>
      <nav>
        {items.map((it) => (
          <a key={it.to} className={`nav ${path.startsWith(it.to) || (it.to === "/inbox" && path.startsWith("/c/")) ? "on" : ""}`} href={it.to} onClick={(e) => { e.preventDefault(); nav(it.to); }}>
            <Icon d={it.icon} /> {it.label} {it.count ? <span className="count">{it.count}</span> : null}
          </a>
        ))}
      </nav>
      <div className="team">
        <div className="label">Team online</div>
        {TEAM.map((t) => (
          <div key={t.name} className="member"><Avatar name={t.name} size={26} /> {t.name}<span className="dot" /></div>
        ))}
      </div>
    </aside>
  );
};

const Row = ({ c, active }: { c: Conv; active?: boolean }) => (
  <a className={`row ${active ? "active" : ""}`} data-id={c.id} href={`/c/${c.id}`} onClick={(e) => { e.preventDefault(); nav(`/c/${c.id}`); }}>
    <Avatar name={c.customer} />
    <div className="row-main">
      <div className="row-top"><b>{c.customer}</b><span className="muted">· {c.company}</span><span className="waiting">{c.waiting}</span></div>
      <div className="subject">{c.subject}</div>
      <div className="preview">{c.preview}</div>
      <div className="chips"><span className={`chip p-${c.priority.toLowerCase()}`}>{c.priority}</span><span className="chip">{c.channel}</span><span className="chip">{c.tag}</span></div>
    </div>
  </a>
);

const Inbox = () => (
  <main className="main">
    <header className="top"><h1>Inbox</h1><div className="search"><Icon d={I.search} size={16} /> Search conversations</div></header>
    <div className="filters"><span className="pill on">Open · {CONVS.length}</span><span className="pill">Waiting on customer · 4</span><span className="pill">Done today · {STATS.resolvedToday}</span></div>
    <div className="list">{CONVS.map((c) => <Row key={c.id} c={c} />)}</div>
  </main>
);

const Conversation = ({ id }: { id: string }) => {
  const c = CONVS.find((x) => x.id === id) ?? CONVS[0];
  const [text, setText] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [sent, setSent] = useState(false);
  const draft = () => {
    setDrafting(true);
    setText("");
    let i = 0;
    const t = setInterval(() => {
      i += 3;
      setText(c.draft.slice(0, i));
      if (i >= c.draft.length) {
        clearInterval(t);
        setDrafting(false);
      }
    }, 22);
  };
  return (
    <main className="main split">
      <section className="list narrow">{CONVS.map((x) => <Row key={x.id} c={x} active={x.id === c.id} />)}</section>
      <section className="thread">
        <header className="thread-head">
          <div><div className="subject big">{c.subject}</div><div className="muted">{c.customer} · {c.email} · #{c.id}</div></div>
          <span className={`chip p-${c.priority.toLowerCase()}`}>{c.priority}</span>
        </header>
        <div className="messages">
          {c.messages.map((m, i) => (
            <div key={i} className="msg"><Avatar name={m.name} size={32} /><div><div className="msg-head"><b>{m.name}</b> <span className="muted">{m.at}</span></div><p>{m.body}</p></div></div>
          ))}
          {sent ? <div className="msg agent"><Avatar name="Maya Chen" size={32} /><div><div className="msg-head"><b>Maya Chen</b> <span className="muted">just now</span></div><p>{text}</p></div></div> : null}
        </div>
        {!sent ? (
          <div className="composer">
            {c.article && text ? <div className="source"><Icon d={I.book} size={14} /> Grounded in <b>{c.article.title}</b> <span className="muted">{c.article.url}</span></div> : null}
            <textarea data-testid="reply" placeholder={`Reply to ${c.customer.split(" ")[0]}…`} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="composer-bar">
              <button className="ghost" data-testid="draft" onClick={draft} disabled={drafting}><Icon d={I.spark} size={16} /> {drafting ? "Drafting…" : "Draft with AI"}</button>
              <button className="primary" data-testid="send" disabled={!text || drafting} onClick={() => setSent(true)}><Icon d={I.send} size={16} /> Send</button>
            </div>
          </div>
        ) : (
          <div className="toast">✓ Reply sent · conversation moved to Done</div>
        )}
      </section>
      <aside className="details">
        <div className="label">Customer</div>
        <div className="cust"><Avatar name={c.customer} size={44} /><div><b>{c.customer}</b><div className="muted">{c.company}</div></div></div>
        <dl><dt>Plan</dt><dd>Growth · $249/mo</dd><dt>Customer since</dt><dd>Aug 2024</dd><dt>Conversations</dt><dd>14</dd><dt>CSAT</dt><dd>5.0 ★</dd></dl>
      </aside>
    </main>
  );
};

const Analytics = () => {
  const max = Math.max(...STATS.week);
  return (
    <main className="main">
      <header className="top"><h1>Analytics</h1><span className="pill">Last 7 days</span></header>
      <div className="cards">
        {[["First response", STATS.firstResponse, "−38% vs last week"], ["CSAT", STATS.csat, "+4 pts"], ["Resolved today", String(STATS.resolvedToday), "+23%"], ["Replies drafted by AI", STATS.aiDrafts, "of all replies"]].map(([k, v, d]) => (
          <div key={k} className="card"><div className="muted">{k}</div><div className="big-num">{v}</div><div className="delta">{d}</div></div>
        ))}
      </div>
      <div className="panel">
        <div className="panel-head"><b>Conversations resolved</b><span className="muted">per day</span></div>
        <div className="bars">
          {STATS.week.map((v, i) => (
            <div key={i} className="bar-col"><div className="bar" style={{ height: `${(v / max) * 100}%` }}><span>{v}</span></div><div className="muted">{STATS.days[i]}</div></div>
          ))}
        </div>
      </div>
    </main>
  );
};

export const App = () => {
  const path = usePath();
  useEffect(() => {
    if (path === "/") nav("/inbox");
  }, [path]);
  return (
    <div className="app">
      <Sidebar path={path} />
      {path.startsWith("/c/") ? <Conversation id={path.split("/")[2]} /> : path.startsWith("/analytics") ? <Analytics /> : <Inbox />}
    </div>
  );
};
