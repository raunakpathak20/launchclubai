/**
 * Original score for a film, generated to its exact length at 120 BPM so the cuts (snapped to
 * 15-frame beats) land on the music. ElevenLabs Music; the key is supplied by the environment or its proxy.
 * Files are cached by prompt and length under <LaunchCut data>/public/music/.
 */
import path from "node:path";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { totalDuration, type VideoSpec } from "../src/remotion/types";
import { GEN } from "../agent/project";

const DIR = path.join(GEN, "music");

export const MOODS = {
  premium: "Premium minimal tech product launch score at 120 BPM in 4/4: a warm felt piano motif, soft analog synth pulses, deep gentle sub bass, light hand percussion entering after the first few bars, a confident lift in the second half, and a clean resolved ending. Elegant, modern, uncluttered, sits under a voice-over. Instrumental only.",
  energetic: "Upbeat modern product launch track at 120 BPM in 4/4: punchy electronic drums from the first bar, bright plucked synths, a driving bass line, short risers before section changes, a big confident final chorus and a hard stop ending. Leaves room for a voice-over. Instrumental only.",
  minimal: "Warm, human acoustic score at 120 BPM in 4/4: fingerpicked guitar and soft piano, light shaker and claps joining after a few bars, gentle strings in the second half, hopeful and honest, a soft resolved ending. Sits under a voice-over. Instrumental only.",
  // Template moods (see src/remotion/templates)
  keynote: "Stage keynote product reveal at 120 BPM in 4/4: a single sustained warm synth pad, a soft heartbeat kick from bar two, airy glassy arpeggio, a slow swell of strings in the second half, one clean bell hit on the reveal, a long elegant resolved ending. Spacious, confident, expensive. Sits under a voice-over. Instrumental only.",
  hype: "Hard-hitting kinetic promo track at 120 BPM in 4/4: punchy trap-influenced drums and claps from the first bar, distorted 808 bass, staccato brass stabs, tape stops and quick risers on section changes, a massive drop in the middle, ends on a hard stop. Bold and loud but leaves room for a voice-over. Instrumental only.",
  editorial: "Refined editorial score at 120 BPM in 4/4: intimate felt piano, brushed snare and upright bass, a light string quartet joining halfway, thoughtful and literary like a magazine documentary, gentle resolved ending. Sits under a calm voice-over. Instrumental only.",
  tech: "Dark minimal developer-tool launch track at 120 BPM in 4/4: precise ticking hi-hats, deep pulsing analog bass, glitchy digital textures, a crisp arpeggiated synth line that builds, a clean confident lift in the second half, tight resolved ending. Futuristic, focused, cool. Sits under a voice-over. Instrumental only.",
  playful: "Playful upbeat pop track at 120 BPM in 4/4: bouncy marimba and plucked bass, handclaps and finger snaps, whistled hook, cheerful synth stabs, a big happy chorus lift, ends with a cute button. Fun, friendly, colorful. Sits under a voice-over. Instrumental only.",
  fix: "Before-and-after story track at 120 BPM in 4/4: the first eight seconds are tense and cluttered, ticking clock, anxious detuned synth pulses and a nervous low drone; then a clean reset into a bright, uplifting groove with warm piano chords, light drums and a rising, relieved melody to a confident resolved ending. Sits under a voice-over. Instrumental only.",
  cinematic: "Cinematic movie-trailer score at 120 BPM: deep sub booms and a low drone, a lone piano motif, ticking percussion building, huge taiko and braam hits, soaring strings and choir in the second half, a final massive hit then silence with a soft reverb tail. Epic and emotional. Sits under a narrator. Instrumental only.",
  signature:
    "Luxurious modern flagship-launch score at 120 BPM in 4/4: shimmering glassy pads and a slow elegant felt-piano motif, crystalline arpeggios like light on glass, a deep warm sub, a soft cinematic swell that opens into a restrained, confident pulse halfway through, silky strings in the final third, and one bright resolved chord at the end with a long reverb tail. Expensive, calm, precise, Apple-keynote restraint. Sits under a voice-over. Instrumental only.",
  social: "Viral short-form social video beat at 120 BPM in 4/4: catchy bouncy hip-hop pop groove from the first beat, punchy kick and snare, playful synth lead hook, bass slides, quick ear-candy fills every bar, high energy throughout, ends on a hard stop. Leaves room for a voice-over. Instrumental only.",
} as const;
export type Mood = keyof typeof MOODS;

export const scoreSpec = async (spec: VideoSpec, mood: Mood = "premium"): Promise<VideoSpec> => {
  const prompt = MOODS[mood];
  const ms = Math.ceil((totalDuration(spec) / 30 + 1.5) * 1000);
  const name = `${createHash("sha1").update(`${prompt}|${ms}`).digest("hex").slice(0, 12)}.mp3`;
  mkdirSync(DIR, { recursive: true });
  if (!existsSync(path.join(DIR, name))) {
    const res = await fetch("https://api.elevenlabs.io/v1/music", {
      method: "POST",
      headers: { "content-type": "application/json", "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "proxy-injected" },
      body: JSON.stringify({ prompt, music_length_ms: ms }),
    });
    if (!res.ok) throw new Error(`Music ${res.status}: ${(await res.text()).slice(0, 200)}`);
    writeFileSync(path.join(DIR, name), Buffer.from(await res.arrayBuffer()));
  }
  return { ...spec, musicFile: `music/${name}` };
};
