/**
 * Synthesises royalty-free sound design + two 120 BPM music beds as WAV files.
 * No samples, no licences: everything is generated from oscillators and noise,
 * then glued with a small Freeverb-style room and gentle tape saturation so it
 * sits like a produced track rather than raw synth tones.
 *   npx tsx scripts/gen-audio.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const SR = 44100;
const OUT = path.resolve("public/sfx");
mkdirSync(OUT, { recursive: true });

const writeWav = (name: string, left: Float32Array, right: Float32Array = left, gain = 0.95) => {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const g = peak > 0 ? gain / peak : 1;
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i] * g)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i] * g)) * 32767), 46 + i * 4);
  }
  writeFileSync(path.join(OUT, `${name}.wav`), buf);
  console.log("wrote", name, (n / SR).toFixed(2) + "s");
};

let seed = 7;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};
const rnd = () => (noise() + 1) / 2;

/** State-variable filter. */
const svf = () => {
  let low = 0;
  let band = 0;
  return (x: number, cutoff: number, q = 0.9) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoff, SR / 6)) / SR);
    low += f * band;
    const high = x - low - q * band;
    band += f * high;
    return { low, band, high };
  };
};
const onePole = (hz: number) => {
  const a = Math.exp((-2 * Math.PI * hz) / SR);
  let y = 0;
  return (x: number) => (y = x * (1 - a) + y * a);
};
const sat = (x: number, drive = 1.2) => Math.tanh(x * drive) / Math.tanh(drive);
const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Freeverb-lite: 4 damped combs + 2 allpasses per channel. */
const reverb = (inL: Float32Array, inR: Float32Array, room = 0.82, damp = 0.35, wet = 0.22) => {
  const combT = [1116, 1188, 1277, 1356];
  const apT = [556, 441];
  const proc = (inp: Float32Array, spread: number) => {
    const out = new Float32Array(inp.length);
    const combs = combT.map((t) => ({ buf: new Float32Array(t + spread), i: 0, store: 0 }));
    const aps = apT.map((t) => ({ buf: new Float32Array(t + spread), i: 0 }));
    for (let n = 0; n < inp.length; n++) {
      const x = inp[n] * 0.12;
      let acc = 0;
      for (const c of combs) {
        const y = c.buf[c.i];
        c.store = y * (1 - damp) + c.store * damp;
        c.buf[c.i] = x + c.store * room;
        c.i = (c.i + 1) % c.buf.length;
        acc += y;
      }
      for (const a of aps) {
        const b = a.buf[a.i];
        a.buf[a.i] = acc + b * 0.5;
        acc = b - acc;
        a.i = (a.i + 1) % a.buf.length;
      }
      out[n] = acc;
    }
    return out;
  };
  const wl = proc(inL, 0);
  const wr = proc(inR, 23);
  for (let n = 0; n < inL.length; n++) {
    inL[n] += wl[n] * wet;
    inR[n] += wr[n] * wet;
  }
};

const buf = (sec: number) => new Float32Array(Math.floor(SR * sec));

/* ================================================================== SFX */

// click — trackpad: soft press + quieter release, band-limited (no harsh tick)
{
  const L = buf(0.14);
  const lp = onePole(4200);
  for (let i = 0; i < L.length; i++) {
    const t = i / SR;
    const press = noise() * Math.exp(-t * 700) * 0.9 + Math.sin(2 * Math.PI * 1500 * t) * Math.exp(-t * 260) * 0.25;
    const rt = t - 0.045;
    const rel = rt > 0 ? noise() * Math.exp(-rt * 900) * 0.35 : 0;
    L[i] = lp(press + rel);
  }
  writeWav("click", L, L, 0.8);
}

// type — seamless 1.2 s loop of laptop keystrokes with human timing
{
  const L = buf(1.2);
  const R = buf(1.2);
  let t0 = 0.01;
  while (t0 < 1.15) {
    const start = Math.floor(t0 * SR);
    const pitch = 0.8 + rnd() * 0.5;
    const vel = 0.55 + rnd() * 0.45;
    const pan = (rnd() - 0.5) * 0.5;
    const bp = svf();
    for (let k = 0; k < SR * 0.06 && start + k < L.length; k++) {
      const t = k / SR;
      const thock = Math.sin(2 * Math.PI * 210 * pitch * t) * Math.exp(-t * 90) * 0.5;
      const clack = bp(noise(), 2600 * pitch, 0.7).band * Math.exp(-t * 320) * 1.4;
      const up = t > 0.03 ? bp(noise(), 3400, 0.8).band * Math.exp(-(t - 0.03) * 500) * 0.35 : 0;
      const s = (thock + clack + up) * vel;
      L[start + k] += s * (1 - pan);
      R[start + k] += s * (1 + pan);
    }
    t0 += 0.055 + rnd() * 0.06 + (rnd() > 0.88 ? 0.09 : 0);
  }
  writeWav("type", L, R, 0.8);
}

// tap — phone glass tap: muted thump with a tiny tick
{
  const L = buf(0.12);
  for (let i = 0; i < L.length; i++) {
    const t = i / SR;
    L[i] = Math.sin(2 * Math.PI * (160 + 120 * Math.exp(-t * 80)) * t) * Math.exp(-t * 55) * 0.8 + noise() * Math.exp(-t * 1400) * 0.25;
  }
  writeWav("tap", L, L, 0.7);
}

// success — two-note soft bell (FM), a fifth apart, with room
{
  const L = buf(1.4);
  const R = buf(1.4);
  const notes = [
    { at: 0, f: midi(88) },
    { at: 0.09, f: midi(95) },
  ];
  for (const n of notes) {
    const s0 = Math.floor(n.at * SR);
    for (let k = 0; s0 + k < L.length; k++) {
      const t = k / SR;
      const idx = 1.6 * Math.exp(-t * 6);
      const v = Math.sin(2 * Math.PI * n.f * t + idx * Math.sin(2 * Math.PI * n.f * 2 * t)) * Math.exp(-t * 4.2) * 0.4;
      L[s0 + k] += v;
      R[s0 + k] += v * 0.92;
    }
  }
  reverb(L, R, 0.78, 0.4, 0.5);
  writeWav("success", L, R, 0.7);
}

// swipe — short airy sheet movement
{
  const L = buf(0.32);
  const R = buf(0.32);
  const f = svf();
  for (let i = 0; i < L.length; i++) {
    const t = i / L.length;
    const env = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 2);
    const s = f(noise(), 1800 + 4000 * t, 0.8).band * env;
    L[i] = s * (1 - t * 0.6);
    R[i] = s * (0.4 + t * 0.6);
  }
  writeWav("swipe", L, R, 0.6);
}

// whoosh — restrained, low-mid air movement panned with the push
{
  const L = buf(0.55);
  const R = buf(0.55);
  const f = svf();
  for (let i = 0; i < L.length; i++) {
    const t = i / L.length;
    const env = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 3);
    const s = f(noise(), 250 + 2400 * Math.sin(Math.PI * t), 0.75).band * env * 1.3;
    L[i] = s * Math.cos((t * Math.PI) / 2);
    R[i] = s * Math.sin((t * Math.PI) / 2);
  }
  writeWav("whoosh", L, R, 0.7);
}

// pop — tiny wooden blip
{
  const L = buf(0.12);
  let ph = 0;
  for (let i = 0; i < L.length; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * (700 * Math.exp(-t * 30) + 420)) / SR;
    L[i] = Math.sin(ph) * Math.exp(-t * 45) * 0.7;
  }
  writeWav("pop", L, L, 0.6);
}

/* ================================================================ MUSIC */

type Track = {
  name: string;
  chords: number[][];
  bass: number[];
  half: boolean; // half-time drums for the dark track
  keys: "rhodes" | "bell";
  padCut: number;
};

const renderTrack = (tr: Track) => {
  const bpm = 120;
  const beat = 60 / bpm;
  const bars = 24;
  const len = Math.floor(SR * beat * 4 * bars);
  const L = new Float32Array(len);
  const R = new Float32Array(len);
  const add = (i: number, l: number, r: number) => {
    if (i >= 0 && i < len) {
      L[i] += l;
      R[i] += r;
    }
  };
  const barLen = beat * 4;
  const drumsFrom = 1; // bar index where drums enter (title VO sits on bar 0)

  // --- pad (detuned saws through slow low-pass)
  const padPh = new Float64Array(16);
  const plf = svf();
  const prf = svf();
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const bar = Math.floor(t / barLen);
    const ch = tr.chords[bar % tr.chords.length];
    let pl = 0;
    let pr = 0;
    ch.forEach((n, k) => {
      for (let d = 0; d < 2; d++) {
        const idx = k * 2 + d;
        padPh[idx] = (padPh[idx] + (midi(n) * (d ? 1.0045 : 0.9955)) / SR) % 1;
        const s = padPh[idx] * 2 - 1;
        if (d) pr += s;
        else pl += s;
      }
    });
    const cut = tr.padCut + 260 * Math.sin(t * 0.3);
    const amp = 0.035 * Math.min(1, t / 1.5);
    const bt = t % beat;
    const pump = bar >= drumsFrom ? 0.6 + 0.4 * Math.min(1, bt / (beat * 0.5)) : 1;
    add(i, plf(pl, cut, 1.1).low * amp * pump, prf(pr, cut, 1.1).low * amp * pump);
  }

  // --- keys: rhodes stabs (bright) or sparse bell arp (dark)
  const stab = (at: number, notes: number[], vel: number) => {
    const s0 = Math.floor(at * SR);
    for (const n of notes) {
      const f = midi(n);
      for (let k = 0; k < SR * 1.4; k++) {
        const t = k / SR;
        let v: number;
        if (tr.keys === "rhodes") {
          const idx = 1.3 * Math.exp(-t * 9) + 0.15;
          v = Math.sin(2 * Math.PI * f * t + idx * Math.sin(2 * Math.PI * f * t)) * Math.exp(-t * 3.2) * (1 - Math.exp(-t * 400));
        } else {
          const idx = 2.2 * Math.exp(-t * 5);
          v = Math.sin(2 * Math.PI * f * t + idx * Math.sin(2 * Math.PI * f * 3.5 * t)) * Math.exp(-t * 2.4);
        }
        const tremolo = 1 + 0.12 * Math.sin(2 * Math.PI * 4.5 * t);
        add(s0 + k, v * vel * 0.06 * tremolo, v * vel * 0.06 * (2 - tremolo));
      }
    }
  };
  for (let bar = 0; bar < bars; bar++) {
    const ch = tr.chords[bar % tr.chords.length];
    const t0 = bar * barLen;
    if (tr.keys === "rhodes") {
      // syncopated: 1, 2&, 3&  (with human micro-timing)
      [0, 1.5, 2.5].forEach((b, k) => stab(t0 + b * beat + (rnd() - 0.5) * 0.012, ch.map((n) => n + 12), k === 0 ? 1 : 0.7));
    } else {
      [0, 0.75, 1.5, 2.5, 3.25].forEach((b, k) => stab(t0 + b * beat, [ch[(k * 2) % ch.length] + 24], 0.55 + (k === 0 ? 0.3 : 0)));
    }
  }

  // --- sub bass (sine + a little 2nd harmonic), eighth-note pattern, sidechained
  {
    const lp = onePole(380);
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const bar = Math.floor(t / barLen);
      if (bar < drumsFrom) continue;
      const root = tr.bass[bar % tr.bass.length];
      const eighth = beat / 2;
      const step = Math.floor((t % barLen) / eighth);
      const st = (t % barLen) - step * eighth;
      const on = tr.half ? [0, 3, 4, 6].includes(step) : [0, 1, 3, 4, 5, 7].includes(step);
      const note = root + (step === 7 && !tr.half ? 12 : 0);
      ph += (2 * Math.PI * midi(note)) / SR;
      const env = on ? Math.min(1, st * 200) * Math.exp(-st * (tr.half ? 3 : 6)) : 0;
      const bt = t % beat;
      const duck = 0.35 + 0.65 * Math.min(1, bt / (beat * 0.35));
      const v = lp(sat(Math.sin(ph) + 0.25 * Math.sin(2 * ph), 1.4)) * env * 0.38 * duck;
      add(i, v, v);
    }
  }

  // --- drums
  const hatHp = svf();
  for (let bar = drumsFrom; bar < bars; bar++) {
    for (let b = 0; b < 4; b++) {
      const tb = bar * barLen + b * beat;
      const kickOn = tr.half ? b === 0 || b === 2 : true;
      if (kickOn) {
        const s0 = Math.floor(tb * SR);
        for (let k = 0; k < SR * 0.4; k++) {
          const t = k / SR;
          const v = Math.sin(2 * Math.PI * (48 + 110 * Math.exp(-t * 38)) * t) * Math.exp(-t * 7.5) * 0.55 + noise() * Math.exp(-t * 900) * 0.05;
          add(s0 + k, v, v);
        }
      }
      // clap / snare on 2 & 4 (bright) or 3 (dark)
      const snareOn = tr.half ? b === 2 : b === 1 || b === 3;
      if (snareOn) {
        const s0 = Math.floor(tb * SR);
        const bp = svf();
        for (let k = 0; k < SR * 0.35; k++) {
          const t = k / SR;
          const flam = (t < 0.012 ? Math.exp(-(t % 0.006) * 900) : 1) * Math.exp(-t * (tr.half ? 11 : 16));
          const v = bp(noise(), tr.half ? 1300 : 1700, 0.8).band * flam * 0.5 + Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 30) * 0.08;
          add(s0 + k, v * 0.95, v * 1.05);
        }
      }
      if (tr.half && bar % 2 === 1 && b === 3) {
        // ghost kick on the 4-and for the half-time groove
        const s0 = Math.floor((tb + beat / 2) * SR);
        for (let k = 0; k < SR * 0.3; k++) {
          const t = k / SR;
          const v = Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-t * 38)) * t) * Math.exp(-t * 9) * 0.35;
          add(s0 + k, v, v);
        }
      }
    }
    // hats: 16ths with groove velocity; open hat on the offbeat
    for (let s = 0; s < 16; s++) {
      const ts = bar * barLen + s * (beat / 4) + (s % 2 ? 0.008 : 0);
      const open = s % 4 === 2;
      const vel = (open ? 0.7 : s % 2 ? 0.35 : 0.55) * (0.85 + rnd() * 0.3);
      if (tr.half && s % 2) continue;
      const s0 = Math.floor(ts * SR);
      const dur = open ? 0.18 : 0.04;
      for (let k = 0; k < SR * dur; k++) {
        const t = k / SR;
        const v = hatHp(noise(), 9000, 0.6).high * Math.exp(-t * (open ? 22 : 90)) * vel * 0.055;
        add(s0 + k, v * 0.8, v * 1.2);
      }
    }
  }

  reverb(L, R, 0.8, 0.4, 0.28);
  // master: gentle tape saturation + fade in over the first beat
  for (let i = 0; i < len; i++) {
    const fin = Math.min(1, i / (SR * 0.5));
    L[i] = sat(L[i] * 1.6, 1.1) * fin;
    R[i] = sat(R[i] * 1.6, 1.1) * fin;
  }
  writeWav(`music-${tr.name}`, L, R, 0.9);
};

// Bright: D major lift — Dmaj9, Bm9, Gmaj7, A6sus
renderTrack({
  name: "bright",
  chords: [
    [50, 54, 57, 61, 64],
    [47, 50, 54, 57, 61],
    [43, 47, 50, 54, 57],
    [45, 50, 52, 54, 57],
  ],
  bass: [38, 35, 31, 33],
  half: false,
  keys: "rhodes",
  padCut: 1100,
});

// Dark: A minor, half-time — Am9, Fmaj7, Dm9, Esus4
renderTrack({
  name: "dark",
  chords: [
    [45, 48, 52, 55, 59],
    [41, 45, 48, 52, 55],
    [38, 41, 45, 48, 52],
    [40, 45, 47, 52, 55],
  ],
  bass: [33, 29, 26, 28],
  half: true,
  keys: "bell",
  padCut: 750,
});
