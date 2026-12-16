import { z } from "zod";

/* ------------------------------------------------------------------ enums */

export const SCENE_TYPES = ["hook", "title", "ui", "split", "exploded", "stats", "wordmark", "end", "page", "clip", "rebuild"] as const;
/** Scenes built from the customer's own footage (screenshots, recordings, AI rebuilds). */
export const FOOTAGE_SCENES = ["page", "clip", "rebuild"] as const;

/** Product-UI B-roll shots. Each is a fully animated, realistic interface. */
export const UI_VARIANTS = [
  "checkout",
  "code",
  "dashboard",
  "upi",
  "payouts",
  "voice",
  "search",
  "chat",
  "benchmark",
] as const;

export const TRANSITIONS = ["cut", "push", "zoom", "wipe", "fade"] as const;
export const FIELDS = ["paper", "ink", "accent"] as const;
export const CAMERAS = ["push", "pan", "macro", "static"] as const;

export const FONTS = ["Inter Tight", "Geist", "Instrument Sans", "Figtree", "Onest", "Inter"] as const;

export const VOICES = [
  "af_heart", "af_bella", "af_nicole", "am_michael", "am_fenrir", "bf_emma", "bm_george", "bm_fable",
  // Studio voices (ElevenLabs). Used when the server has an ElevenLabs key; see server/voice.ts.
  "el_eric", "el_daniel", "el_george", "el_matilda", "el_alice", "el_sarah", "el_brian",
  "el_ranbir", "el_saavi", "el_viraj", "el_raju", "el_zara", "el_tarini", "el_lily",
] as const;

export const ASPECTS = ["16:9", "9:16", "1:1", "4:5"] as const;
export const MARKS = ["stripes", "orbit", "wave", "notch", "grid", "spark", "cut"] as const;
export const TRACKS = ["bright", "dark", "none"] as const;

/* ---------------------------------------------------------------- schemas */

export const ItemSchema = z.object({
  title: z.string(),
  value: z.string().optional(),
  description: z.string().optional(),
});

export const REGION_KINDS = ["heading", "button", "input", "image", "card", "nav", "text"] as const;

/** A box on a captured page, in CSS pixels of that capture. */
export const RegionSchema = z.object({
  id: z.string(),
  kind: z.enum(REGION_KINDS),
  label: z.string(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
});

export const CaptureSchema = z.object({
  src: z.string(),
  /** CSS pixel size of the captured page (the image itself is 2x). */
  width: z.number(),
  height: z.number(),
  regions: z.array(RegionSchema),
  /** The page with numbered region boxes drawn on, in chunks, for a vision model to plan from. */
  marked: z.array(z.string()).optional(),
  /** Bands of the page (CSS px) showing broken copy; never zoomed into. */
  bad: z.array(z.object({ y: z.number(), h: z.number() })).optional(),
});

/** A stretch of a screen recording worth showing, with where to zoom. */
export const MomentSchema = z.object({
  id: z.string(),
  start: z.number(),
  end: z.number(),
  score: z.number(),
  /** Zoom targets (seconds from the start of the file; x/y 0..1 of the frame; z = zoom). */
  zooms: z.array(z.object({ t: z.number(), x: z.number(), y: z.number(), z: z.number() })),
  thumb: z.string().optional(),
});

export const REBUILD_BLOCKS = ["input", "button", "text", "list", "cards", "stat", "chips"] as const;
/** An AI's structured reading of a screenshot, re-animated as a live UI. */
export const RebuildSchema = z.object({
  app: z.string(),
  nav: z.array(z.string()),
  title: z.string(),
  blocks: z.array(
    z.object({
      kind: z.enum(REBUILD_BLOCKS),
      label: z.string(),
      value: z.string().optional(),
      items: z.array(z.string()).optional(),
      /** Where the block sits in the screenshot (fractions of its width/height), for screenshot-true animation. */
      box: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }).optional(),
      /** The block's background colour, sampled from the screenshot (covers it until it is revealed). */
      fill: z.string().optional(),
      /** Text colour inside the block, sampled from the screenshot. */
      ink: z.string().optional(),
    }),
  ),
});

export const FootageSchema = z.object({
  id: z.string(),
  kind: z.enum(["page", "image", "video"]),
  title: z.string().optional(),
  url: z.string().optional(),
  /** page: desktop capture; image: the upload (regions may be empty). */
  desktop: CaptureSchema.optional(),
  /** page: phone-width capture, used for 9:16. */
  mobile: CaptureSchema.optional(),
  /** video: transcoded file, its pixel size and length in seconds. */
  video: z
    .object({
      src: z.string(),
      width: z.number(),
      height: z.number(),
      duration: z.number(),
      /** Mouse path recorded with the flow (seconds; x/y 0..1 of the frame), drawn as a smooth cursor over the clip. */
      cursor: z.array(z.object({ t: z.number(), x: z.number(), y: z.number(), down: z.boolean().optional() })).optional(),
      /** The clean product area in source px: letterbox bars, burned-in subtitles and banners cropped away. */
      clean: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }).optional(),
    })
    .optional(),
  /** video: stretches never to use (title cards, mascots, subtitles over the UI, other-language text, popups). */
  avoid: z.array(z.object({ start: z.number(), end: z.number(), reason: z.string() })).optional(),
  moments: z.array(MomentSchema).optional(),
  /** video: zoom points for the whole recording (where the screen changes, and how much). */
  track: z.array(z.object({ t: z.number(), x: z.number(), y: z.number(), z: z.number() })).optional(),
  /** video: contact sheets, one frame every `step` seconds, stamped with its time (for the planner). */
  timeline: z.object({ step: z.number(), sheets: z.array(z.string()) }).optional(),
  rebuild: RebuildSchema.optional(),
});

/** page: one narration line tied to the one region it describes. The camera lands, then the line plays. */
export const BeatSchema = z.object({
  region: z.string(),
  vo: z.string(),
  voFile: z.string().optional(),
  voFrames: z.number().optional(),
});
export type Beat = z.infer<typeof BeatSchema>;

/** Launch-film templates, each a complete visual and editing language. */
export const TEMPLATES = ["keynote", "kinetic", "editorial", "neon", "pop", "fix", "cinema", "social", "signature"] as const;
export type TemplateId = (typeof TEMPLATES)[number];

export const SceneSchema = z.object({
  id: z.string(),
  type: z.enum(SCENE_TYPES),
  durationInFrames: z.number().int().min(15).max(900),
  transition: z.enum(TRANSITIONS),
  field: z.enum(FIELDS),
  headline: z.string(),
  kicker: z.string().optional(),
  /** One word/phrase from the headline set in the accent colour (no gradients). */
  highlight: z.string().optional(),
  ui: z.enum(UI_VARIANTS).optional(),
  /** A custom shot written by a coding agent for this product (launchcut/shots/<name>.tsx). Wins over `ui`. */
  shot: z.string().optional(),
  camera: z.enum(CAMERAS).optional(),
  items: z.array(ItemSchema).optional(),
  /** Voice-over line spoken during this scene. */
  vo: z.string().optional(),
  /** Generated audio file for `vo` (path under public/ or absolute URL). */
  voFile: z.string().optional(),
  /** Length of voFile in frames (set by the voice generator). */
  voFrames: z.number().optional(),
  /** Start frame of each spoken word within voFile (from the TTS alignment), for word-timed captions. */
  voWords: z.array(z.number()).optional(),
  /** Optional per-scene voice override (e.g. to showcase a second voice). */
  voice: z.enum(VOICES).optional(),
  /** Frame inside the scene where the voice-over starts (default: just after the cut). */
  voAt: z.number().optional(),
  /** Footage scenes: which asset (Footage.id) this scene shows. */
  asset: z.string().optional(),
  /** page: region ids the camera visits, in order. */
  regions: z.array(z.string()).optional(),
  /** page: narration beats (replace `regions` and the scene-level `vo`). */
  beats: z.array(BeatSchema).optional(),
  /** page: region id the cursor clicks. */
  click: z.string().optional(),
  /** clip: moment id, plus its in/out points in seconds (copied when planned). */
  moment: z.string().optional(),
  clipStart: z.number().optional(),
  clipEnd: z.number().optional(),
});

export const BrandSchema = z.object({
  name: z.string(),
  tagline: z.string(),
  url: z.string(),
  paper: z.string(),
  ink: z.string(),
  accent: z.string(),
  /** Text colour used on the accent field. */
  onAccent: z.string(),
  font: z.enum(FONTS),
  voice: z.enum(VOICES),
  cta: z.string(),
  /** Currency symbol used in money UIs. */
  currency: z.string().optional(),
  /** Geometric brand symbol used in the wordmark and UI. */
  mark: z.enum(MARKS),
  logoUrl: z.string().optional(),
  /** The product's own font files (launchcut/assets/fonts), loaded before the first frame. */
  fontFiles: z.array(z.object({ family: z.string(), src: z.string(), weight: z.string().optional(), style: z.string().optional() })).optional(),
  /** The product's headline and text families (must be in fontFiles). */
  fontDisplay: z.string().optional(),
  fontText: z.string().optional(),
  /** brand: templates set headlines in fontDisplay; template: the template's own face. */
  typeface: z.enum(["brand", "template"]).optional(),
});

export const VideoSpecSchema = z.object({
  brand: BrandSchema,
  aspect: z.enum(ASPECTS),
  music: z.enum(TRACKS),
  sfx: z.boolean(),
  voiceover: z.boolean(),
  scenes: z.array(SceneSchema).min(1),
  /** A generated score (path under public/) used instead of the stock `music` track. */
  musicFile: z.string().optional(),
  /** The customer's own footage the film can use. */
  footage: z.array(FootageSchema).optional(),
  /** Visual + editing template (see src/remotion/templates). Omitted: the classic engine look. */
  template: z.enum(TEMPLATES).optional(),
  /** Where files written after bundling are served from during a render (agent mode). */
  serve: z.object({ cache: z.string().optional(), project: z.string().optional() }).optional(),
});

export type SceneType = (typeof SCENE_TYPES)[number];
export type UiVariant = (typeof UI_VARIANTS)[number];
export type TransitionType = (typeof TRANSITIONS)[number];
export type Field = (typeof FIELDS)[number];
export type CameraMove = (typeof CAMERAS)[number];
export type FontKey = (typeof FONTS)[number];
export type VoiceId = (typeof VOICES)[number];
export type Aspect = (typeof ASPECTS)[number];
export type MarkStyle = (typeof MARKS)[number];
export type Track = (typeof TRACKS)[number];
export type Item = z.infer<typeof ItemSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type Brand = z.infer<typeof BrandSchema>;
export type VideoSpec = z.infer<typeof VideoSpecSchema>;
export type Region = z.infer<typeof RegionSchema>;
export type Capture = z.infer<typeof CaptureSchema>;
export type Moment = z.infer<typeof MomentSchema>;
export type Rebuild = z.infer<typeof RebuildSchema>;
export type Footage = z.infer<typeof FootageSchema>;

/* ----------------------------------------------------------------- timing */

export const FPS = 30;
/** Music is 120 BPM → one beat = 15 frames, one bar = 60 frames. Cuts land on beats. */
export const BEAT = 15;
export const BAR = 60;

export const DIMENSIONS: Record<Aspect, { width: number; height: number }> = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
};

export const TRANSITION_FRAMES: Record<TransitionType, number> = {
  cut: 0,
  push: 12,
  zoom: 14,
  wipe: 16,
  fade: 12,
};

export const totalDuration = (spec: VideoSpec) =>
  spec.scenes.reduce((sum, s, i) => sum + s.durationInFrames - (i === 0 ? 0 : TRANSITION_FRAMES[s.transition]), 0);

export const sceneStarts = (spec: VideoSpec) => {
  const starts: number[] = [];
  let t = 0;
  spec.scenes.forEach((s, i) => {
    if (i > 0) t -= TRANSITION_FRAMES[s.transition];
    starts.push(t);
    t += s.durationInFrames;
  });
  return starts;
};

/** Round a duration up to the next beat so the following cut lands on the music. */
export const snapToBeat = (frames: number) => Math.ceil(frames / BEAT) * BEAT;

/* ----------------------------------------------------------------- labels */

export const SCENE_LABELS: Record<SceneType, string> = {
  hook: "Hook (opening line over your product)",
  title: "Title card",
  ui: "Product shot",
  split: "Feature split",
  exploded: "Exploded UI (3D)",
  stats: "Numbers",
  wordmark: "Wordmark reveal",
  end: "End card",
  page: "Your site (screenshot)",
  clip: "Your recording",
  rebuild: "Your UI, re-animated",
};

export const UI_LABELS: Record<UiVariant, string> = {
  checkout: "Checkout payment",
  code: "Code editor (API)",
  dashboard: "Revenue dashboard",
  upi: "UPI phone payment",
  payouts: "Payouts table",
  voice: "Voice studio",
  search: "Search → AI answer",
  chat: "AI chat",
  benchmark: "Model benchmarks",
};

export const TRANSITION_LABELS: Record<TransitionType, string> = {
  cut: "Cut (on beat)",
  push: "Push",
  zoom: "Zoom through",
  wipe: "Colour wipe",
  fade: "Dip",
};

export const FIELD_LABELS: Record<Field, string> = { paper: "Paper", ink: "Ink", accent: "Accent" };
export const CAMERA_LABELS: Record<CameraMove, string> = { push: "Slow push", pan: "Pan", macro: "Macro detail", static: "Locked off" };
export const VOICE_LABELS: Record<VoiceId, string> = {
  af_heart: "Heart · warm US female",
  af_bella: "Bella · bright US female",
  af_nicole: "Nicole · soft US female",
  am_michael: "Michael · calm US male",
  am_fenrir: "Fenrir · deep US male",
  bf_emma: "Emma · British female",
  bm_george: "George · British male",
  bm_fable: "Fable · British male",
  el_eric: "Eric · studio, smooth US male",
  el_daniel: "Daniel · studio, British broadcaster",
  el_george: "George · studio, warm British storyteller",
  el_matilda: "Matilda · studio, professional US female",
  el_alice: "Alice · studio, clear British female",
  el_sarah: "Sarah · studio, confident US female",
  el_brian: "Brian · studio, deep US male",
  el_ranbir: "Ranbir · studio, Indian English male, neutral",
  el_saavi: "Saavi · studio, Indian English female, warm",
  el_viraj: "Viraj · studio, Indian English male, smooth",
  el_raju: "Raju · studio, Hindi male, clear and warm",
  el_zara: "Zara · studio, Hindi female, soft professional",
  el_tarini: "Tarini · studio, Hindi female, calm",
  el_lily: "Lily · studio, velvety British actress",
};
