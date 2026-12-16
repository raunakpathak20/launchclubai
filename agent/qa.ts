/**
 * Automatic QA for a rendered film, and the loudness master. Needs ffmpeg on the PATH.
 *
 * Checks (targets from docs/RESEARCH.md):
 *   duration   matches the spec's timeline
 *   loudness   -14 LUFS integrated (±1), true peak at or under -1 dBTP
 *   black      no black gaps inside the film (a short dip at a cut is an edit, not a gap)
 *   stillness  under 10% of the film still (end card excluded), no hold over 1.5 s
 *   cuts       hard cuts per 30 s: about 2 is typical, more than 6 reads as choppy
 *   reading    every headline is on screen long enough to read: letters / 15 + 1 s a line
 *   blur       no stretch of a second or more much softer than the rest
 *   silence    no dead air of 2 s+ while a voice-over is expected
 *   speech     (optional) speech-to-text of the mix compared with the script
 *
 * Usage: npx tsx agent/qa.ts <video.mp4> [spec.json] [--stt]
 */
import { execFile, spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { TRANSITION_FRAMES, sceneStarts, totalDuration, type VideoSpec } from "../src/remotion/types";

const run = promisify(execFile);
const FPS = 30;

export type QaCheck = { status: "pass" | "warn" | "fail"; detail: string; [k: string]: unknown };
export type QaReport = { file: string; duration: number; status: "pass" | "warn" | "fail"; checks: Record<string, QaCheck> };

const ff = async (args: string[]) => {
  const r = await run("ffmpeg", ["-hide_banner", "-nostats", ...args], { maxBuffer: 1 << 26 }).catch((e) => e as { stderr: string });
  return String(r.stderr ?? "");
};

export const probeDuration = async (file: string) => {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return parseFloat(stdout.trim());
};

const sceneAt = (spec: VideoSpec | undefined, starts: number[], sec: number) => {
  if (!spec) return "";
  let idx = 0;
  starts.forEach((s, i) => sec * FPS >= s && (idx = i));
  const s = spec.scenes[idx];
  return ` (${s.id ?? `${idx + 1} ${s.type}`})`;
};
const span = (a: number, b: number) => `${a.toFixed(1)}-${b.toFixed(1)} s`;

/* ------------------------------------------------------------------ master */

/** Two-pass loudness master to -14 LUFS / -1.5 dBTP; the video stream is copied untouched. */
export const master = async (input: string, out: string) => {
  const err = await ff(["-i", input, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]);
  const m = JSON.parse(err.slice(err.lastIndexOf("{"), err.lastIndexOf("}") + 1)) as Record<string, string>;
  const af = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`;
  await run("ffmpeg", ["-v", "error", "-y", "-i", input, "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", out], { maxBuffer: 1 << 26 });
};

/* ------------------------------------------------------------------ checks */

const loudness = async (file: string): Promise<QaCheck> => {
  const err = await ff(["-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const sum = err.slice(err.lastIndexOf("Summary:"));
  const i = sum.match(/I:\s+(-?[\d.]+) LUFS/);
  const p = sum.match(/Peak:\s+(-?[\d.]+) dBFS/);
  if (!i) return { status: "fail", detail: "no audio track" };
  const lufs = parseFloat(i[1]), peak = p ? parseFloat(p[1]) : 0;
  return { status: Math.abs(lufs + 14) <= 1 && peak <= -1 ? "pass" : "fail", lufs, true_peak: peak, detail: `${lufs.toFixed(1)} LUFS, ${peak.toFixed(1)} dBTP (target -14 LUFS, at most -1 dBTP)` };
};

const black = async (file: string, dur: number, cuts: number[]): Promise<QaCheck> => {
  const err = await ff(["-i", file, "-an", "-vf", "blackdetect=d=0.25:pix_th=0.02", "-f", "null", "-"]);
  const gaps = [...err.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [parseFloat(m[1]), parseFloat(m[2])] as const);
  const inner = gaps.filter(([a, b]) => a > 0.3 && b < dur - 0.3);
  const dip = ([a, b]: readonly [number, number]) => b - a <= 0.6 && cuts.some((c) => c - 0.2 <= a && a <= c + 0.7);
  const bad = inner.filter((g) => !dip(g));
  const dips = inner.length - bad.length;
  return { status: bad.length ? "fail" : "pass", gaps: bad, detail: bad.length ? `${bad.length} black gap(s): ${bad.map(([a, b]) => span(a, b)).join(", ")}` : `no black gaps${dips ? ` (${dips} dip(s) to black at cuts)` : ""}` };
};

/** Still stretches (TeaserKit's measure: freezedetect n=0.002 d=0.5), end card excluded. */
const stillness = async (file: string, dur: number, spec: VideoSpec | undefined, starts: number[]): Promise<QaCheck> => {
  const err = await ff(["-i", file, "-an", "-vf", "freezedetect=n=0.002:d=0.5", "-f", "null", "-"]);
  const s = [...err.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => parseFloat(m[1]));
  const e = [...err.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => parseFloat(m[1]));
  const last = spec?.scenes.length ? spec.scenes[spec.scenes.length - 1] : undefined;
  const endAt = last && ["end", "wordmark"].includes(last.type) ? starts[starts.length - 1] / FPS : dur - 2;
  const holds = s.map((a, i) => [a, Math.min(e[i] ?? dur, endAt)] as const).filter(([a, b]) => b - a > 0.05 && a < endAt);
  const still = holds.reduce((n, [a, b]) => n + (b - a), 0);
  const pct = (still / Math.max(1, endAt)) * 100;
  const longest = holds.reduce((m, [a, b]) => (b - a > m[1] - m[0] ? [a, b] : m), [0, 0] as readonly [number, number]);
  const long = holds.filter(([a, b]) => b - a > 1.5);
  const ok = pct < 10 && !long.length;
  return {
    status: ok ? "pass" : "warn",
    percent: Math.round(pct * 10) / 10,
    longest: Math.round((longest[1] - longest[0]) * 10) / 10,
    holds: long.map(([a, b]) => span(a, b) + sceneAt(spec, starts, a)),
    detail: `${pct.toFixed(1)}% still before the end card (target under 10%), longest hold ${(longest[1] - longest[0]).toFixed(1)} s (target 1.5 s or less)${long.length ? `: ${long.map(([a, b]) => span(a, b) + sceneAt(spec, starts, a)).join(", ")}` : ""}`,
  };
};

/** Hard cuts (scene score over 0.3, the same threshold TeaserKit's checker uses). */
const cuts = async (file: string, dur: number): Promise<QaCheck> => {
  const err = await ff(["-i", file, "-an", "-vf", "scdet=threshold=30", "-f", "null", "-"]);
  const at = [...err.matchAll(/lavfi\.scd\.time:\s*([\d.]+)/g)].map((m) => parseFloat(m[1]));
  const per30 = (at.length / Math.max(1, dur)) * 30;
  return {
    status: per30 > 6 ? "warn" : "pass",
    count: at.length,
    per30: Math.round(per30 * 10) / 10,
    first: at[0],
    detail: `${at.length} hard cut(s), ${per30.toFixed(1)} per 30 s (typical 2, at most 6)${at.length ? `; first at ${at[0].toFixed(1)} s` : ""}. Prefer transforming the frame in place over cutting.`,
  };
};

/** Every headline on screen long enough to read: letters / 15 + 1 s a line, plus 0.4 s between lines. */
export const readingTime = (spec: VideoSpec): QaCheck => {
  const short: string[] = [];
  spec.scenes.forEach((s, i) => {
    const lines = (s.headline ?? "").split("\n").map((l) => l.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
    if (!lines.length) return;
    const need = lines.reduce((n, l) => n + l.length / 15 + 1, 0) + 0.4 * (lines.length - 1);
    const on = (s.durationInFrames - (i ? TRANSITION_FRAMES[s.transition] : 0) / 2 - (spec.scenes[i + 1] ? TRANSITION_FRAMES[spec.scenes[i + 1].transition] / 2 : 0)) / FPS;
    if (on < need * 0.85) short.push(`${s.id ?? `${i + 1} ${s.type}`}: "${s.headline.replace(/\n/g, " / ")}" is on ${on.toFixed(1)} s, needs ${need.toFixed(1)} s`);
  });
  return { status: short.length ? "warn" : "pass", short, detail: short.length ? `${short.length} headline(s) too short to read: ${short.join("; ")}` : "every headline has time to be read" };
};

/** Fine detail over coarse detail, measured where the frame has structure (sharp UI ≈ 0.4-0.6, soft ≈ 0.2). */
const detailRatios = (file: string): Promise<(number | null)[]> =>
  new Promise((resolve, reject) => {
    const W = 960, H = 540, N = W * H;
    const p = spawn("ffmpeg", ["-v", "error", "-i", file, "-an", "-vf", `fps=4,scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"]);
    const out: (number | null)[] = [];
    let buf = Buffer.alloc(0);
    const box = (src: Float32Array, r: number) => {
      // integral image box blur with edge clamping
      const I = new Float64Array((W + 1) * (H + 1));
      for (let y = 0; y < H; y++) {
        let row = 0;
        for (let x = 0; x < W; x++) {
          row += src[y * W + x];
          I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row;
        }
      }
      const dst = new Float32Array(N);
      for (let y = 0; y < H; y++) {
        const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
        for (let x = 0; x < W; x++) {
          const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
          const s = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0];
          dst[y * W + x] = s / ((y1 - y0) * (x1 - x0));
        }
      }
      return dst;
    };
    const frame = (g: Buffer) => {
      const f = new Float32Array(N);
      for (let i = 0; i < N; i++) f[i] = g[i];
      const b1 = box(f, 1), b4 = box(f, 4);
      let hf = 0, mf = 0, n = 0;
      for (let i = 0; i < N; i++) {
        const m = Math.abs(b1[i] - b4[i]);
        if (m > 2) {
          hf += Math.abs(f[i] - b1[i]);
          mf += m;
          n++;
        }
      }
      out.push(n > 500 ? hf / n / (mf / n + 1e-6) : null);
    };
    p.stdout.on("data", (d: Buffer) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= N) {
        frame(buf.subarray(0, N));
        buf = buf.subarray(N);
      }
    });
    p.on("error", reject);
    p.on("close", () => resolve(out));
  });

const blur = async (file: string, spec: VideoSpec | undefined, starts: number[]): Promise<QaCheck> => {
  const r = await detailRatios(file);
  const soft: [number, number][] = [];
  let runStart = -1;
  [...r, null].forEach((v, i) => {
    if (v !== null && v < 0.26) {
      if (runStart < 0) runStart = i;
    } else {
      if (runStart >= 0 && i - runStart >= 4) soft.push([runStart / 4, (i - 1) / 4]);
      runStart = -1;
    }
  });
  const vals = r.filter((v): v is number => v !== null).sort((a, b) => a - b);
  const where = soft.map(([a, b]) => span(a, b) + sceneAt(spec, starts, a));
  return { status: soft.length ? "warn" : "pass", median: vals.length ? Math.round(vals[vals.length >> 1] * 1000) / 1000 : null, soft: where, detail: soft.length ? `soft for 1 s+ at ${where.join(", ")}` : "sharp throughout" };
};

const silence = async (file: string, spec: VideoSpec | undefined): Promise<QaCheck> => {
  if (spec && !spec.voiceover) return { status: "pass", detail: "no voice-over expected" };
  const err = await ff(["-i", file, "-vn", "-af", "silencedetect=n=-40dB:d=2", "-f", "null", "-"]);
  const s = [...err.matchAll(/silence_start: ([\d.]+)/g)].map((m) => parseFloat(m[1]));
  return { status: s.length ? "warn" : "pass", starts: s, detail: s.length ? `${s.length} silent gap(s) of 2 s+ at ${s.map((x) => `${x.toFixed(1)} s`).join(", ")}` : "no dead air" };
};

/* ------------------------------------------------------------------ speech */

const UNITS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS: Record<string, number> = Object.fromEntries("twenty thirty forty fifty sixty seventy eighty ninety".split(" ").map((w, i) => [w, 10 * (i + 2)]));
const MULT: Record<string, number> = { hundred: 100, thousand: 1000, lakh: 100000, million: 1000000, crore: 10000000 };
const isNum = (w: string) => UNITS.includes(w) || w in TENS || w in MULT;

/** ["a","hundred","and","twenty","voices"] → ["120","voices"], applied to script and transcript alike. */
const spoken = (words: string[]) => {
  const out: string[] = [];
  for (let i = 0; i < words.length; ) {
    const w = words[i];
    if (!(isNum(w) || (w === "a" && words[i + 1] in MULT))) {
      out.push(w);
      i++;
      continue;
    }
    let total = 0, cur = 0, j = i;
    for (; j < words.length; j++) {
      const x = words[j];
      if (UNITS.includes(x)) cur += UNITS.indexOf(x);
      else if (x in TENS) cur += TENS[x];
      else if (x === "hundred") cur = Math.max(cur, 1) * 100;
      else if (x in MULT) (total += Math.max(cur, 1) * MULT[x]), (cur = 0);
      else if (x === "a" && words[j + 1] in MULT) continue;
      else if (x === "and" && j > i && isNum(words[j + 1] ?? "")) continue;
      else break;
    }
    out.push(String(total + cur));
    i = j;
  }
  return out;
};
const words = (s: string) => spoken(s.toLowerCase().replace(/(\d),(\d)/g, "$1$2").replace(/-/g, " ").match(/[\p{L}\p{N}]+/gu) ?? []);

/** Longest-common-subsequence match of script words heard in the transcript. */
const matched = (a: string[], b: string[]) => {
  const prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let diag = 0;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = a[i - 1] === b[j - 1] ? diag + 1 : Math.max(prev[j], prev[j - 1]);
      diag = up;
    }
  }
  return prev[b.length];
};

const speech = async (file: string, spec: VideoSpec): Promise<QaCheck> => {
  const lines = spec.scenes.flatMap((s) => [s.vo ?? "", ...(s.beats ?? []).map((b) => b.vo ?? "")]).filter(Boolean);
  if (!lines.length) return { status: "pass", detail: "no VO lines" };
  const { stdout } = await run("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "16000", "-f", "mp3", "-"], { encoding: "buffer", maxBuffer: 1 << 28 });
  const form = new FormData();
  form.append("model_id", "scribe_v1");
  form.append("file", new Blob([new Uint8Array(stdout)], { type: "audio/mpeg" }), "a.mp3");
  // The key comes from ELEVENLABS_API_KEY, or from a network proxy that injects it.
  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", body: form, headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "proxy-injected" } });
  if (!res.ok) throw new Error(`speech-to-text ${res.status}`);
  const r = (await res.json()) as { text: string; language_code?: string };
  const ref = words(lines.join(" ")), hyp = words(r.text);
  const ratio = matched(ref, hyp) / Math.max(1, ref.length);
  const lang = r.language_code ?? "?";
  return {
    status: ratio >= 0.95 ? "pass" : ratio >= 0.85 ? "warn" : "fail",
    match: Math.round(ratio * 1000) / 1000,
    language: lang,
    transcript: r.text,
    detail: `${Math.round(ratio * 100)}% of the script heard, language ${lang}`,
  };
};

/* -------------------------------------------------------------------- run */

export const qa = async (file: string, spec?: VideoSpec, o: { stt?: boolean } = {}): Promise<QaReport> => {
  const dur = await probeDuration(file);
  const starts = spec ? sceneStarts(spec) : [];
  const cutTimes = starts.slice(1).map((s) => s / FPS);
  const checks: Record<string, QaCheck> = {};
  if (spec) {
    const want = totalDuration(spec) / FPS;
    checks.duration = { status: Math.abs(dur - want) < 0.5 ? "pass" : "fail", detail: `${dur.toFixed(2)} s vs spec ${want.toFixed(2)} s` };
  }
  const [l, b, st, c, bl, si] = await Promise.all([loudness(file), black(file, dur, cutTimes), stillness(file, dur, spec, starts), cuts(file, dur), blur(file, spec, starts), silence(file, spec)]);
  Object.assign(checks, { loudness: l, black: b, stillness: st, cuts: c });
  if (spec) checks.reading = readingTime(spec);
  Object.assign(checks, { blur: bl, silence: si });
  if (spec && o.stt && spec.voiceover) checks.speech = await speech(file, spec).catch((e) => ({ status: "warn" as const, detail: `speech check skipped: ${(e as Error).message}` }));
  const worst = Object.values(checks).reduce<QaReport["status"]>((w, v) => (v.status === "fail" ? "fail" : v.status === "warn" && w === "pass" ? "warn" : w), "pass");
  return { file, duration: Math.round(dur * 100) / 100, status: worst, checks };
};

export const formatQa = (r: QaReport) =>
  [`QA ${r.status.toUpperCase()}  ${r.file}  (${r.duration.toFixed(1)} s)`, ...Object.entries(r.checks).map(([k, v]) => `  ${v.status.toUpperCase().padEnd(4)}  ${k.padEnd(9)} ${v.detail}`)].join("\n");

if (process.argv[1] && /agent[\\/]qa\.ts$/.test(process.argv[1])) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!args[0]) {
    console.error("Usage: npx tsx agent/qa.ts <video.mp4> [spec.json] [--stt] [--json out.json]");
    process.exit(2);
  }
  const spec = args[1] ? (JSON.parse(readFileSync(args[1], "utf8")) as VideoSpec) : undefined;
  const r = await qa(args[0], spec, { stt: process.argv.includes("--stt") });
  const j = process.argv.indexOf("--json");
  if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(r, null, 2));
  console.log(formatQa(r));
  process.exit(r.status === "fail" ? 1 : 0);
}
