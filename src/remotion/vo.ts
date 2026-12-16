import { FPS, TRANSITION_FRAMES, snapToBeat, type Scene, type VideoSpec, type VoiceId } from "./types";

/** Frames between a scene's cut and the first word of its voice-over. */
export const VO_LEAD = 6;
/** Breathing room after the last word before the next cut starts. */
export const VO_TAIL = 12;

/** Minimum on-screen time per scene so every UI interaction can finish. */
export const MIN_FRAMES: Record<string, number> = {
  title: 60,
  stats: 105,
  wordmark: 75,
  end: 105,
  split: 135,
  exploded: 120,
  checkout: 135,
  code: 150,
  dashboard: 135,
  upi: 150,
  payouts: 135,
  voice: 120,
  search: 180,
  chat: 165,
  benchmark: 105,
};

/** Stable 32-bit FNV-1a hash, identical in Node and the browser. */
export const hash = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
};

export const voiceFor = (spec: VideoSpec, s: Scene): VoiceId => s.voice ?? spec.brand.voice;
export const voKey = (voice: VoiceId, text: string) => hash(`${voice}|${text.trim()}`);
export const voPath = (key: string) => `vo/${key}.wav`;

/** Frames the camera takes to travel to a region. */
export const MOVE = 28;
const BEAT_IN = 18, BEAT_GAP = 6;
export const PAGE_OUTRO = 22;
/** Rough spoken length before the audio exists (Kokoro reads about 2.6 words a second). */
export const estimateFrames = (text: string) => Math.ceil((text.trim().split(/\s+/).length / 2.6) * FPS) + 6;

/**
 * When each beat of a page scene happens, in scene frames: the camera leaves at `at`, lands at
 * `at + MOVE`, the line starts just before it lands and the next move waits for the line to end.
 */
export const beatTimes = (s: Scene) => {
  let t = BEAT_IN;
  const out = (s.beats ?? []).map((b) => {
    const len = b.voFrames ?? estimateFrames(b.vo);
    const at = t;
    const voAt = at + MOVE - 8;
    const until = voAt + len + BEAT_GAP;
    t = until;
    return { region: b.region, at, voAt, len, until };
  });
  return { beats: out, end: t + PAGE_OUTRO };
};

export const minFrames = (s: Scene) => {
  if (s.type === "page" && s.beats?.length) return beatTimes(s).end + (s.click && !s.beats.some((b) => b.region === s.click) ? 60 : 0);
  // Footage scenes: give every visited region its beat; a clip runs at least its own length (max 8 s).
  if (s.type === "page") return 54 + 48 * Math.max(1, (s.regions ?? []).length) + (s.click ? 24 : 0);
  if (s.type === "clip" && s.clipStart !== undefined && s.clipEnd !== undefined) return Math.min(240, Math.max(75, Math.round((s.clipEnd - s.clipStart) * FPS)));
  if (s.type === "rebuild") return 210;
  if (s.type === "hook") return 54;
  const k = (s.type === "ui" && s.ui) || s.type;
  return MIN_FRAMES[k] ?? 90;
};

/**
 * Attach generated voice files and let the narration drive the edit:
 * each scene lasts as long as its line needs (plus the next transition's overlap),
 * never shorter than its visuals need, and always ends on a beat.
 */
export const applyVoice = (spec: VideoSpec, table: Record<string, number>): VideoSpec => ({
  ...spec,
  scenes: spec.scenes.map((s, i) => {
    const next = spec.scenes[i + 1];
    const overlap = next ? TRANSITION_FRAMES[next.transition] : 0;
    let voFile: string | undefined;
    let voFrames: number | undefined;
    if (s.type === "page" && s.beats?.length) {
      const beats = s.beats.map((b) => {
        const key = voKey(voiceFor(spec, s), b.vo);
        return spec.voiceover && b.vo.trim() && table[key] ? { ...b, voFile: voPath(key), voFrames: table[key] } : { ...b, voFile: undefined, voFrames: undefined };
      });
      const t = { ...s, beats, vo: undefined, voFile: undefined, voFrames: undefined };
      return { ...t, durationInFrames: snapToBeat(Math.max(minFrames(t) + overlap, s.durationInFrames)) };
    }
    if (spec.voiceover && s.vo?.trim()) {
      const key = voKey(voiceFor(spec, s), s.vo);
      if (table[key]) {
        voFile = voPath(key);
        voFrames = table[key];
      }
    }
    const need = voFrames ? (s.voAt ?? VO_LEAD) + voFrames + VO_TAIL + overlap : 0;
    return { ...s, voFile, voFrames, durationInFrames: snapToBeat(Math.max(minFrames(s), s.durationInFrames, need)) };
  }),
});

export const secondsToFrames = (sec: number) => Math.ceil(sec * FPS);
