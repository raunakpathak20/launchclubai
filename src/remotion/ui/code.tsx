import React from "react";
import { useCurrentFrame } from "remotion";
import { Window } from "../core/kit";
import { EASE, tween } from "../motion";
import { MONO, useTheme } from "../theme";
import { DESK, fx, fy, type Shot } from "./shot";

const CPS = 40;
const C = {
  kw: "#c792ea",
  str: "#a5d6a7",
  num: "#f7b267",
  prop: "#8ab4f8",
  fn: "#82d2ce",
  com: "rgba(255,255,255,0.32)",
  text: "#e6e6e6",
  punc: "rgba(230,230,230,0.6)",
};

const tokenize = (line: string) => {
  const out: { t: string; c: string }[] = [];
  const re = /(\/\/.*$)|("[^"]*")|\b(import|from|const|await|new|return|export|async|function)\b|\b(\d[\d_]*)\b|([A-Za-z_$][\w$]*)(?=\s*:)|([A-Za-z_$][\w$]*)(?=\()|([{}()[\];,.])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ t: line.slice(last, m.index), c: C.text });
    const c = m[1] ? C.com : m[2] ? C.str : m[3] ? C.kw : m[4] ? C.num : m[5] ? C.prop : m[6] ? C.fn : C.punc;
    out.push({ t: m[0], c });
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push({ t: line.slice(last), c: C.text });
  return out;
};

const program = (name: string) => {
  const v = name.toLowerCase().replace(/[^a-z]/g, "");
  const head = [`import ${name.replace(/\s/g, "")} from "${v}";`, `const ${v} = new ${name.replace(/\s/g, "")}(process.env.${v.toUpperCase()}_KEY);`, ""];
  const typed = [`// Create a payment`, `const payment = await ${v}.payments.create({`, `  amount: 4900,`, `  currency: "usd",`, `  customer: "cus_8fK2Lx",`, `});`];
  return { head, typed };
};
const TYPE_START = 10;

const timeline = (typed: string[]) => {
  let t = TYPE_START;
  const starts = typed.map((l) => {
    const s = t;
    t += (l.length / CPS) * 30 + 3;
    return s;
  });
  return { starts, end: t };
};

const Code: React.FC = () => {
  const f = useCurrentFrame();
  const { brand } = useTheme();
  const { head, typed } = program(brand.name);
  const { starts, end } = timeline(typed);
  const run = end + 8;
  const resp = [
    "{",
    `  "id": "pay_3Nf8Q2LkZvR9",`,
    `  "object": "payment",`,
    `  "amount": 4900,`,
    `  "currency": "usd",`,
    `  "status": "succeeded"`,
    "}",
  ];
  const lineH = 40;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: DESK.wx, top: DESK.wy }}>
        <Window w={DESK.ww} h={DESK.wh} title="pay.js — checkout-api" style={{ background: "#0f1012", color: C.text, border: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ position: "absolute", inset: 0, background: "#0f1012", display: "flex" }}>
            <div style={{ width: 240, borderRight: "1px solid rgba(255,255,255,0.06)", padding: "24px 20px", fontFamily: MONO, fontSize: 16, color: "rgba(230,230,230,0.5)", display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ color: "rgba(230,230,230,0.32)", fontSize: 13, letterSpacing: "0.04em" }}>EXPLORER</div>
              {["src", "  pay.js", "  webhooks.js", "  server.js", "package.json", ".env"].map((n) => (
                <div key={n} style={{ whiteSpace: "pre", color: n.trim() === "pay.js" ? "#fff" : undefined }}>
                  {n}
                </div>
              ))}
            </div>
            <div style={{ flex: 1, position: "relative" }}>
              <div style={{ height: 44, display: "flex", alignItems: "flex-end", padding: "0 0 0 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <div style={{ padding: "10px 22px", fontFamily: MONO, fontSize: 15, color: "#fff", borderRight: "1px solid rgba(255,255,255,0.06)", background: "#16171a" }}>pay.js</div>
              </div>
              <div style={{ padding: "26px 0", fontFamily: MONO, fontSize: 24, lineHeight: `${lineH}px` }}>
                {[...head, ...typed].map((line, i) => {
                  const ti = i - head.length;
                  let shown = line;
                  let caret = false;
                  if (ti >= 0) {
                    const s = starts[ti];
                    const n = Math.max(0, Math.min(line.length, Math.floor(((f - s) / 30) * CPS)));
                    shown = line.slice(0, n);
                    caret = f >= s && (ti === typed.length - 1 ? f < run : f < starts[ti + 1]);
                    if (f < s) shown = "";
                  }
                  return (
                    <div key={i} style={{ display: "flex", whiteSpace: "pre", background: caret ? "rgba(255,255,255,0.035)" : undefined }}>
                      <span style={{ width: 70, textAlign: "right", paddingRight: 26, color: "rgba(230,230,230,0.22)" }}>{i + 1}</span>
                      <span>
                        {tokenize(shown).map((tk, k) => (
                          <span key={k} style={{ color: tk.c }}>
                            {tk.t}
                          </span>
                        ))}
                        {caret && Math.floor(f / 8) % 2 === 0 ? <span style={{ display: "inline-block", width: 2, height: 28, background: "#fff", verticalAlign: -5 }} /> : null}
                      </span>
                    </div>
                  );
                })}
              </div>
              {/* Terminal */}
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, borderTop: "1px solid rgba(255,255,255,0.08)", background: "#0b0b0d", padding: "18px 28px", fontFamily: MONO, fontSize: 20, lineHeight: "30px" }}>
                <div style={{ color: "rgba(230,230,230,0.35)", fontSize: 13, letterSpacing: "0.04em", marginBottom: 10 }}>TERMINAL</div>
                {f >= run ? (
                  <div style={{ color: "#e6e6e6" }}>
                    <span style={{ color: C.fn }}>$</span> node src/pay.js
                  </div>
                ) : null}
                {resp.map((r, i) => {
                  const s = run + 10 + i * 2.5;
                  if (f < s) return null;
                  const ok = r.includes("succeeded");
                  return (
                    <div key={i} style={{ whiteSpace: "pre", color: ok ? "#3ecf8e" : "rgba(230,230,230,0.78)", opacity: tween(f, [s, s + 4], [0, 1]) }}>
                      {r}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Window>
      </div>
    </div>
  );
};

export const code: Shot = {
  stage: { w: DESK.w, h: DESK.h },
  focus: (D) => {
    const { end } = timeline(program("x").typed);
    return [
      { x: fx(560), y: fy(250), at: 0 },
      { x: fx(620), y: fy(360), at: Math.min(D - 40, TYPE_START + 40) },
      { x: fx(560), y: fy(700), at: Math.min(D - 30, end + 14) },
    ];
  },
  cues: () => {
    const { end } = timeline(program("x").typed);
    return [
      { at: TYPE_START, sfx: "type", len: end - TYPE_START },
      { at: end + 8, sfx: "click" },
      { at: end + 24, sfx: "pop", vol: 0.35 },
    ];
  },
  Component: Code,
};

export const _ease = EASE;
