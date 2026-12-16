/**
 * Voice-over generation with Kokoro-82M (runs locally on CPU, Apache-2.0 weights).
 * Each line is synthesised, then mastered with ffmpeg the way a VO engineer would:
 * high-pass to clear rumble, gentle presence lift, de-harsh, light compression,
 * loudness normalised to -16 LUFS, with 60 ms of silence trimmed/padded at the head.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, unlinkSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { secondsToFrames, voKey, voPath, voiceFor } from "../src/remotion/vo";
import type { VideoSpec, VoiceId } from "../src/remotion/types";

const run = promisify(execFile);
import { CACHE, GEN as PUBLIC } from "../agent/project";
const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";

type Tts = { generate: (text: string, o: { voice: string; speed?: number }) => Promise<{ save: (p: string) => Promise<void> | void }> };
let ttsPromise: Promise<Tts> | null = null;

const loadTts = () =>
  (ttsPromise ??= (async () => {
    const tf = (await import("@huggingface/transformers")) as unknown as { env: { localModelPath: string; cacheDir: string; allowRemoteModels: boolean; allowLocalModels: boolean } };
    tf.env.localModelPath = path.resolve(import.meta.dirname, "../models") + "/";
    // downloaded weights go to LaunchCut's writable cache, not into node_modules
    tf.env.cacheDir = path.join(CACHE, "models") + "/";
    tf.env.allowLocalModels = true;
    const mod = (await import("kokoro-js")) as unknown as { KokoroTTS: { from_pretrained: (id: string, o: object) => Promise<Tts> } };
    return mod.KokoroTTS.from_pretrained(MODEL_ID, { dtype: "fp32", device: "cpu" });
  })());

const probe = async (file: string) => {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return parseFloat(stdout.trim());
};

/** Slightly slower read for narration; brand lines are delivered with a little more air. */
const SPEED: Partial<Record<VoiceId, number>> = { am_fenrir: 0.92, am_michael: 0.95, af_heart: 0.97, af_bella: 0.97 };

/** ElevenLabs voice ids for the studio voices. The API key is supplied by the environment (or its proxy). */
const ELEVEN: Record<string, string> = {
  el_eric: "cjVigY5qzO86Huf0OWal", el_daniel: "onwK4e9ZLuTAKqWW03F9", el_george: "JBFqnCBsd6RMkjVDRZzb",
  el_matilda: "XrExE9yKIg1WjnnlVkGX", el_alice: "Xb7hH8MSUJpSbSDYk0k2", el_sarah: "EXAVITQu4vr4xnSDxMaL", el_brian: "nPczCjzI2devNBz1zQrb",
  // India (ElevenLabs voice library): Indian English, then Hindi.
  el_ranbir: "2iAXJEMO2o0PqUHzvZwQ", el_saavi: "H8bdWZHK2OgZwTN7ponr", el_viraj: "1U02n4nD6AdIZ9CjF053",
  el_raju: "zT03pEAEi0VHKciJODfn", el_zara: "OtEfb2LVzIE45wdYe54M", el_tarini: "kiaJRdXJzloFWi6AtFBf",
  // Premium narrator (Signature template)
  el_lily: "pFZP5JQG7iQjIQuC4Bku",
};
/** Per-voice delivery: the premium narrator reads slower, with a touch more colour. */
const TUNE: Partial<Record<string, { stability: number; style: number; speed: number }>> = { el_lily: { stability: 0.5, style: 0.22, speed: 0.98 } };
export const isStudioVoice = (v: string) => v in ELEVEN;

/** Local (Kokoro) stand-in for each studio voice, used when no ElevenLabs key is set. */
export const LOCAL_VOICE: Record<string, VoiceId> = {
  el_eric: "am_michael", el_daniel: "bm_george", el_george: "bm_fable", el_matilda: "af_heart", el_alice: "bf_emma", el_sarah: "af_bella",
  el_brian: "am_fenrir", el_ranbir: "am_michael", el_saavi: "af_heart", el_viraj: "am_michael", el_raju: "am_michael", el_zara: "af_nicole",
  el_tarini: "af_nicole", el_lily: "bf_emma",
};

let elevenProbe: Promise<boolean> | null = null;
/**
 * Whether ElevenLabs answers with the configured key (ELEVENLABS_API_KEY, or one a proxy injects).
 * A key without the permission to read models still counts: it can speak.
 */
export const elevenAvailable = () =>
  (elevenProbe ??= (async () => {
    if (process.env.LAUNCHCUT_LOCAL_VOICE === "1") return false;
    try {
      const res = await fetch("https://api.elevenlabs.io/v1/models", { headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "proxy-injected" }, signal: AbortSignal.timeout(8000) });
      if (res.ok) return true;
      return /missing_permissions/.test(await res.text());
    } catch {
      return false;
    }
  })());

const elevenTts = async (voice: string, text: string, out: string) => {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN[voice]}?output_format=mp3_44100_192`, {
    method: "POST",
    headers: { "content-type": "application/json", "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "proxy-injected" },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: { stability: 0.55, similarity_boost: 0.78, style: 0.1, use_speaker_boost: true, speed: 1.06, ...TUNE[voice] },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const { writeFileSync } = await import("node:fs");
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
};

export const synthesize = async (voice: VoiceId, text: string): Promise<{ file: string; frames: number; key: string }> => {
  const key = voKey(voice, text);
  const rel = voPath(key);
  const out = path.join(PUBLIC, rel);
  mkdirSync(path.dirname(out), { recursive: true });
  if (!existsSync(out)) {
    const raw = out.replace(/\.wav$/, isStudioVoice(voice) ? ".raw.mp3" : ".raw.wav");
    if (isStudioVoice(voice)) await elevenTts(voice, text.trim(), raw);
    else {
      const tts = await loadTts();
      const audio = await tts.generate(text.trim(), { voice, speed: SPEED[voice] ?? 1 });
      await audio.save(raw);
    }
    const chain = [
      "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02",
      "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse",
      "highpass=f=80",
      "equalizer=f=220:t=q:w=1.2:g=-1.5",
      "equalizer=f=3200:t=q:w=1.4:g=2",
      "equalizer=f=7500:t=q:w=2:g=-1.5",
      "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2",
      "loudnorm=I=-16:TP=-1.5:LRA=7",
      "adelay=60|60",
      "aresample=48000",
    ].join(",");
    await run("ffmpeg", ["-y", "-v", "error", "-i", raw, "-af", chain, "-ac", "2", "-c:a", "pcm_s16le", out]);
    unlinkSync(raw);
  }
  const frames = secondsToFrames(await probe(out));
  return { file: rel, frames, key };
};

/** Generate every VO line in a spec. Returns key → frames. */
export const voiceSpec = async (spec: VideoSpec, onLine?: (id: string) => void) => {
  const table: Record<string, number> = {};
  for (const s of spec.scenes) {
    if (s.type === "page" && s.beats?.length) {
      for (const b of s.beats) {
        if (!b.vo.trim()) continue;
        const r = await synthesize(voiceFor(spec, s), b.vo);
        table[r.key] = r.frames;
      }
      onLine?.(s.id);
      continue;
    }
    if (!s.vo?.trim()) continue;
    const r = await synthesize(voiceFor(spec, s), s.vo);
    table[r.key] = r.frames;
    onLine?.(s.id);
  }
  return table;
};

/* ---------------------------------------------------------------- word timing */

/**
 * Start frame of every word of `text` inside a voiced line, from ElevenLabs speech-to-text word
 * timestamps (cached next to the audio as .words.json). Used for word-timed captions.
 * If the transcript's word count differs from the text, words are matched by position.
 */
export const wordTimes = async (rel: string, text: string): Promise<number[] | undefined> => {
  const file = path.join(PUBLIC, rel);
  const cache = file.replace(/\.\w+$/, ".words.json");
  const { readFileSync, writeFileSync } = await import("node:fs");
  let starts: number[];
  if (existsSync(cache)) starts = JSON.parse(readFileSync(cache, "utf8"));
  else {
    const form = new FormData();
    form.append("model_id", "scribe_v1");
    form.append("file", new Blob([readFileSync(file)], { type: "audio/wav" }), "line.wav");
    const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "proxy-injected" }, body: form });
    if (!res.ok) return undefined;
    const r = (await res.json()) as { words?: { type: string; start: number }[] };
    starts = (r.words ?? []).filter((w) => w.type === "word").map((w) => w.start);
    writeFileSync(cache, JSON.stringify(starts));
  }
  const n = text.split(/\s+/).filter(Boolean).length;
  if (!starts.length || !n) return undefined;
  const pick = (i: number) => starts[Math.min(starts.length - 1, Math.round((i * (starts.length - 1)) / Math.max(1, n - 1)))];
  return Array.from({ length: n }, (_, i) => Math.round((starts.length === n ? starts[i] : pick(i)) * 30));
};

/** Attach word timings to every voiced scene (for templates with word-timed captions). */
export const attachWordTimes = async (spec: VideoSpec): Promise<VideoSpec> => ({
  ...spec,
  scenes: await Promise.all(spec.scenes.map(async (s) => (s.voFile && s.vo ? { ...s, voWords: await wordTimes(s.voFile, s.vo) } : s))),
});
