/**
 * LaunchCut MCP server (stdio). Lets any coding agent (Claude Code, Codex, Cursor, Antigravity,
 * Gemini CLI, VS Code, Windsurf...) direct launch films and carousels of the product it is working on.
 *
 *   node /path/to/launchcut/bin/launchcut.mjs mcp     (or: npx tsx agent/mcp.ts)
 */
// stdout carries the protocol: everything else goes to stderr.
console.log = console.info = console.debug = (...a: unknown[]) => console.error(...a);

import path from "node:path";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { ASPECTS, VOICE_LABELS, VOICES, MARKS, FONTS, TRANSITIONS, CAMERAS } from "../src/remotion/types";
import { TEMPLATE_META } from "../src/remotion/templates/meta";
import { project, filmPath, shotFiles, ROOT } from "./project";
import { GENERIC_UI, lint, loadFilm, readFootage, toSpec, seconds } from "./film";
import { projectBundle } from "./bundle";
import { captureScreens, recordFlow, readImage, type Step } from "./capture";
import { stills, startRender, waitJob, allJobs, type Job } from "./render";
import { elevenAvailable } from "../server/voice";
import { extractBrand, describeBrand } from "./brand";
import { loadCarousel, lintCarousel, renderCarousel } from "./carousel";
import { readingTime } from "./qa";

const VERSION = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).version as string;
const PLAYBOOK = () => readFileSync(path.join(ROOT, "agent/PLAYBOOK.md"), "utf8");

const server = new McpServer(
  { name: "launchcut", version: VERSION },
  {
    instructions:
      "LaunchCut makes a product's launch assets from the codebase you are working in: a teaser (15-30 s), a narrated launch film (40-70 s) and a carousel (LinkedIn PDF + Instagram PNGs), all in the product's own design system. Start with get_playbook (workflow and craft rules), then extract_brand with the running app's URL. Files live in <repo>/launchcut/: brand.json, teaser.json, launch.json, carousel.json, custom animated shots in shots/*.tsx. Always pass project_dir (the product repo's absolute path).",
  },
);

type Content = { type: "text"; text: string } | { type: "image"; data: string; mimeType: string };
const text = (t: string): Content => ({ type: "text", text: t });
const image = (file: string): Content[] => {
  const data = readImage(file);
  return data ? [{ type: "image", data, mimeType: file.endsWith(".png") ? "image/png" : "image/jpeg" }] : [];
};
const ok = (...c: (Content | Content[])[]) => ({ content: c.flat() });
const fail = (e: unknown) => ({ content: [text(`Error: ${e instanceof Error ? e.message : String(e)}`)], isError: true });
const projectArg = { project_dir: z.string().optional().describe("Absolute path of the product's repo (where launchcut/ lives). Defaults to the server's working directory.") };

/* ------------------------------------------------------------------ guide */

server.registerTool(
  "get_playbook",
  { title: "LaunchCut playbook", description: "The director's playbook: the workflow, story structure, script and shot craft, the film JSON format and the review checklist. Read it before making a film.", inputSchema: {}, annotations: { readOnlyHint: true } },
  async () => ok(text(PLAYBOOK())),
);

server.registerTool(
  "list_templates",
  {
    title: "Templates and options",
    description: "The 9 film templates (look, best for, pacing brief, default voice and music mood), and the valid voices, aspects, transitions, cameras, marks, fonts and built-in generic shots.",
    inputSchema: {},
    annotations: { readOnlyHint: true },
  },
  async () => {
    const eleven = await elevenAvailable();
    const t = TEMPLATE_META.map((m) => `## ${m.id} — ${m.name}: ${m.tagline}\n${m.description}\nBest for: ${m.bestFor}. Default aspect ${m.aspect}, voice ${m.voice}, music mood ${m.mood}.\nBrief: ${m.brief}`).join("\n\n");
    const o = [
      `Studio voices ${eleven ? "available" : "NOT available (no ElevenLabs key; local voices stand in automatically)"}.`,
      `voices: ${VOICES.map((v) => `${v} (${VOICE_LABELS[v]})`).join("; ")}`,
      `aspects: ${ASPECTS.join(", ")}`,
      `transitions: ${TRANSITIONS.join(", ")} · cameras: ${CAMERAS.join(", ")}`,
      `marks (brand symbol when there is no logo): ${MARKS.join(", ")} · fonts: ${FONTS.join(", ")}`,
      `built-in generic shots (placeholders, prefer custom shots): ${GENERIC_UI.join(", ")}`,
      "Template demo films: https://claude.ai/artifact/G25KFZDw7X1Tjb2qoCsfuQ (Templates section).",
    ].join("\n");
    return ok(text(`${t}\n\n# Options\n${o}`));
  },
);

/* -------------------------------------------------------------- footage */

const StepSchema = z
  .object({
    action: z.enum(["click", "type", "press", "hover", "select", "scroll", "wait", "goto"]),
    selector: z.string().optional().describe("CSS or Playwright selector (e.g. 'button:has-text(\"Create\")', '[data-testid=save]')"),
    text: z.string().optional().describe("type: the text to type"),
    key: z.string().optional().describe("press: e.g. 'Enter'"),
    value: z.string().optional().describe("select: option value"),
    y: z.number().optional().describe("scroll: pixels"),
    path: z.string().optional().describe("goto: path or URL"),
    ms: z.number().optional().describe("wait: milliseconds (or the timeout when waiting for a selector)"),
    pause: z.number().optional().describe("milliseconds to hold after this step"),
    delay: z.number().optional().describe("type: ms between keystrokes (default 55)"),
  })
  .describe("One user action");

const AuthSchema = z
  .object({
    storage_state: z.string().optional().describe("Playwright storageState JSON file, relative to the project"),
    cookies: z.array(z.object({ name: z.string(), value: z.string(), domain: z.string().optional(), path: z.string().optional() })).optional(),
    local_storage: z.record(z.string(), z.string()).optional(),
    headers: z.record(z.string(), z.string()).optional(),
  })
  .optional();

const common = {
  ...projectArg,
  base_url: z.string().describe("Where the app is running, e.g. http://localhost:3000"),
  auth: AuthSchema,
  color_scheme: z.enum(["light", "dark"]).optional(),
  hide: z.array(z.string()).optional().describe("Extra selectors to hide (banners, chat widgets). Common dev overlays are hidden already."),
  dismiss_overlays: z.boolean().optional().describe("Click away cookie banners and hide fixed popups (for marketing pages)"),
};

/* ---------------------------------------------------------------- brand */

server.registerTool(
  "extract_brand",
  {
    title: "Extract the design system",
    description:
      "Read the product's design system from its code (Tailwind v3/v4, CSS variables, theme files, next/font, @fontsource, @font-face, logo files, manifest) and, when base_url is given, from the running app's computed styles (accent from primary buttons and links, fonts by usage, radius, header logo, the font files it loads). Writes launchcut/brand.json, copies the logo and font files into launchcut/assets/, and returns a brand sheet to check. Films and carousels use it as their defaults (the product's own colours, logo and typeface). Run it first; re-run after changing the brand.",
    inputSchema: {
      ...projectArg,
      base_url: z.string().optional().describe("Where the app runs (e.g. http://localhost:3000). Strongly recommended: computed styles are more reliable than code alone."),
      routes: z.array(z.string()).optional().describe("Routes to sample (default ['/']). Add a main app screen, e.g. ['/', '/dashboard']."),
      auth: AuthSchema,
      color_scheme: z.enum(["light", "dark"]).optional(),
      force_logo: z.boolean().optional().describe("Replace launchcut/assets/logo.* if it exists"),
    },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const { kit, sheet } = await extractBrand(p, { base_url: a.base_url, routes: a.routes, auth: a.auth, color_scheme: a.color_scheme, force_logo: a.force_logo });
      return ok(text(`Wrote launchcut/brand.json.\n${describeBrand(kit)}\n\nCheck the sheet: wrong accent or font? Fix launchcut/brand.json by hand (it is plain JSON) or set brand.accent / brand.typeface in the film.`), ...(sheet ? [image(sheet)] : []));
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "capture_screens",
  {
    title: "Capture app screens",
    description:
      "Screenshot routes of the product's running app (desktop 1440 wide at 2x; optionally phone) for `page` scenes. Optional steps run first (open a modal, fill a form). Returns each screen's regions (id, kind, label) for page scenes, and a marked image with numbered boxes.",
    inputSchema: {
      ...common,
      pages: z
        .array(
          z.object({
            id: z.string().describe("Footage id to use as the scene's asset, e.g. 'dashboard'"),
            path: z.string().describe("Route, e.g. /dashboard"),
            steps: z.array(StepSchema).optional(),
            wait_for: z.string().optional().describe("Selector that shows the data has loaded"),
            devices: z.enum(["desktop", "mobile", "both"]).optional(),
          }),
        )
        .min(1),
    },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const res = await captureScreens(p, { ...a, pages: a.pages.map((x) => ({ ...x, steps: x.steps as Step[] | undefined })) });
      const parts: (Content | Content[])[] = [];
      for (const r of res) {
        parts.push(text(`### ${r.id} — "${r.title}" (${r.url})\n${r.desktop ? `desktop ${r.desktop.size} · ` : ""}${r.regions.length} regions: ${r.regions.map((g) => `${g.id} ${g.kind} "${g.label.slice(0, 40)}"`).join(" | ")}`));
        if (r.marked[0]) parts.push(image(r.marked[0]));
      }
      parts.push(text(`Saved to launchcut/assets/ (registry: launchcut/assets/footage.json). Use as { "type": "page", "asset": "<id>", "regions": ["r3","r7"] }.`));
      return ok(...parts);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "record_flow",
  {
    title: "Record an interaction",
    description:
      "Record a real interaction in the running app as sharp video with a visible, human-moving cursor (for `clip` scenes). Each click/type becomes a camera zoom target. Keep a flow to one task, 4-10 s. Returns a contact sheet of the recording.",
    inputSchema: {
      ...common,
      id: z.string().describe("Footage id, e.g. 'create-flow'"),
      start_path: z.string().describe("Route to start on"),
      steps: z.array(StepSchema).min(1),
      device: z.enum(["desktop", "mobile"]).optional(),
      wait_for: z.string().optional(),
    },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const r = await recordFlow(p, { ...a, steps: a.steps as Step[] });
      return ok(text(`Recorded ${r.id}: ${r.seconds.toFixed(1)} s at ${r.size}. Actions at ${r.actions.map((x) => `${x.t}s ${x.kind}`).join(", ")}.\nUse as { "type": "clip", "asset": "${r.id}" } (optionally clipStart/clipEnd in seconds).`), image(r.sheet));
    } catch (e) {
      return fail(e);
    }
  },
);

/* ---------------------------------------------------------------- shots */

server.registerTool(
  "new_shot",
  {
    title: "Scaffold a custom shot",
    description:
      "Create launchcut/shots/<name>.tsx from a complete, working starter (desktop browser or phone). Then rewrite it as the product's real screen and interaction (read the starter and the playbook's Shot craft section). Use it in a scene as { \"type\": \"ui\", \"shot\": \"<name>\" }.",
    inputSchema: { ...projectArg, name: z.string().regex(/^[A-Za-z0-9_-]+$/).describe("Shot name, e.g. 'create-invoice'"), kind: z.enum(["desktop", "phone"]).optional(), overwrite: z.boolean().optional() },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const file = path.join(p.shots, `${a.name}.tsx`);
      if (existsSync(file) && !a.overwrite) return fail(new Error(`${file} exists (pass overwrite: true to replace it).`));
      const src = readFileSync(path.join(ROOT, "agent/starters", `${a.kind ?? "desktop"}.tsx`), "utf8").replace(/__NAME__/g, a.name);
      writeFileSync(file, src);
      ensureTypes(p.dir);
      return ok(text(`Created ${file}.\n\n${src}`));
    } catch (e) {
      return fail(e);
    }
  },
);

/** A tsconfig in launchcut/ so editors and tsc resolve `launchcut/kit`, react and remotion to LaunchCut's copies. */
const ensureTypes = (dir: string) => {
  const f = path.join(dir, "tsconfig.json");
  if (existsSync(f)) return;
  const nm = path.join(ROOT, "node_modules");
  writeFileSync(
    f,
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022", module: "ESNext", moduleResolution: "Bundler", jsx: "react-jsx", strict: true, skipLibCheck: true, noEmit: true,
          paths: { "launchcut/kit": [path.join(ROOT, "src/remotion/kit/index.tsx")], react: [path.join(nm, "react")], "react/*": [path.join(nm, "react/*")], remotion: [path.join(nm, "remotion")], "@remotion/*": [path.join(nm, "@remotion/*")] },
          typeRoots: [path.join(nm, "@types")],
        },
        include: ["shots/**/*"],
      },
      null,
      2,
    ),
  );
};

/* ---------------------------------------------------------------- check */

server.registerTool(
  "check_film",
  {
    title: "Check a film",
    description: "Validate a film or carousel JSON (schema, references to shots and captures, copy length, structure, unsourced numbers) and compile the custom shots. Fix every error before preview or render.",
    inputSchema: { ...projectArg, film: z.string().describe("Film or carousel file, e.g. launchcut/launch.json or launchcut/carousel.json"), compile: z.boolean().optional().describe("Also compile custom shots (default true)") },
    annotations: { readOnlyHint: true },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const file = filmPath(p, a.film);
      if (existsSync(file) && "slides" in JSON.parse(readFileSync(file, "utf8"))) {
        const c = loadCarousel(file);
        const issues = lintCarousel(c, p);
        if (!issues.some((i) => i.level === "error")) await projectBundle(p).catch((e) => issues.push({ level: "error", message: `Shots failed to compile:\n${(e as Error).message.slice(0, 3000)}` }));
        const lines = [`Carousel: ${c.slides.length} slides, ${c.size}, style ${c.style}.`, ...issues.map((i) => `${i.level.toUpperCase()}${i.scene ? ` [${i.scene}]` : ""}: ${i.message}`)];
        if (!issues.length) lines.push("No issues. Next: render_carousel.");
        return { content: [text(lines.join("\n"))], isError: issues.some((i) => i.level === "error") };
      }
      const film = loadFilm(file);
      const issues = lint(film, p);
      const lines: string[] = [];
      let compiled = "";
      let info: Record<string, { frames?: number }> | undefined;
      if (a.compile !== false && !issues.some((i) => i.level === "error")) {
        try {
          const b = await projectBundle(p);
          info = b.info;
          compiled = `Shots compiled: ${b.shots.map((n) => `${n} (${b.info[n]?.frames ?? "?"} frames)`).join(", ") || "none"}.`;
        } catch (e) {
          issues.push({ level: "error", message: `Shots failed to compile:\n${(e as Error).message.slice(0, 3000)}` });
        }
      }
      if (!issues.some((i) => i.level === "error")) {
        const spec = toSpec(film, p, undefined, info);
        const words = film.scenes.reduce((n, s) => n + (s.vo ?? "").split(/\s+/).filter(Boolean).length, 0);
        lines.push(`${film.scenes.length} scenes, template ${film.template}. Before voicing about ${seconds(spec).toFixed(0)} s; ${words} VO words ≈ ${(words / 2.4).toFixed(0)} s of speech.`);
      }
      for (const i of issues) lines.push(`${i.level.toUpperCase()}${i.scene ? ` [${i.scene}]` : ""}: ${i.message}`);
      if (compiled) lines.push(compiled);
      if (!issues.length) lines.push("No issues. Next: preview.");
      return { content: [text(lines.join("\n"))], isError: issues.some((i) => i.level === "error") };
    } catch (e) {
      return fail(e);
    }
  },
);

/* -------------------------------------------------------------- preview */

server.registerTool(
  "preview",
  {
    title: "Preview stills",
    description:
      "Render stills of the cut (default: one per scene, once it has settled) and return a labelled contact sheet so you can review it. Voice-over is generated first (cached), because it sets each scene's length. Use scenes/frames/per_scene to look closer.",
    inputSchema: {
      ...projectArg,
      film: z.string(),
      aspect: z.enum(ASPECTS).optional(),
      scenes: z.array(z.string()).optional().describe("Only these scene ids"),
      per_scene: z.number().int().min(1).max(3).optional().describe("Stills per scene (1-3)"),
      frames: z.array(z.number().int()).optional().describe("Exact frames (30 fps) instead of per-scene stills"),
      full_size: z.boolean().optional().describe("Also return each still at full size (costs more tokens)"),
    },
    annotations: { readOnlyHint: true },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const r = await stills(p, { film: a.film, aspect: a.aspect, scenes: a.scenes, frames: a.frames, perScene: a.per_scene });
      const starts = r.spec.scenes.map((s) => `${s.id} ${s.type} ${(s.durationInFrames / 30).toFixed(1)}s`).join(" · ");
      const reading = readingTime(r.spec);
      return ok(
        text(`${r.seconds.toFixed(1)} s at ${r.spec.aspect}. Scenes: ${starts}.${r.notes.length ? `\n${r.notes.join("\n")}` : ""}\nReading time: ${reading.detail}.\nSheet: ${r.sheet}`),
        image(r.sheet),
        ...(a.full_size ? r.files.map((f) => image(f.file)) : []),
      );
    } catch (e) {
      return fail(e);
    }
  },
);

/* --------------------------------------------------------------- render */

const describeJob = (j: Job) => {
  const head = `Job ${j.id} (${j.film}): ${j.status}${j.step ? ` — ${j.step}` : ""} · ${Math.round(j.progress * 100)}% · ${Math.round(((j.finished ?? Date.now()) - j.started) / 1000)} s`;
  const outs = j.outputs.map((o) => {
    const qa = o.qa ? `QA ${o.qa.status.toUpperCase()}: ${Object.entries(o.qa.checks).map(([k, c]) => `${k} ${c.status}${c.status !== "pass" ? ` (${c.detail})` : ""}`).join("; ")}` : "";
    return `- ${o.aspect}: ${o.video} (${o.seconds.toFixed(1)} s)${qa ? `\n  ${qa}` : ""}${o.thumbnails.length ? `\n  thumbnails: ${o.thumbnails.join(", ")}` : ""}`;
  });
  return [head, ...outs, ...j.notes.map((n) => `note: ${n}`), ...(j.error ? [`error: ${j.error}`] : [])].join("\n");
};

server.registerTool(
  "render",
  {
    title: "Render a film",
    description:
      "Start rendering a film to MP4: voice-over, original score, render per aspect ratio, loudness master (-14 LUFS), auto QA (black frames, freezes, blur, silence, speech vs script) and thumbnails. Returns a job id at once; poll render_status. Outputs go to launchcut/out/.",
    inputSchema: {
      ...projectArg,
      film: z.string(),
      aspects: z.array(z.enum(ASPECTS)).optional().describe("Default: the film's aspect"),
      quality: z.enum(["draft", "final"]).optional().describe("draft: half size, no master/QA, fast. final (default): full quality."),
    },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      loadFilm(filmPath(p, a.film));
      const j = startRender(p, { film: a.film, aspects: a.aspects, quality: a.quality });
      return ok(text(`Started job ${j.id}. A 60 s film takes a few minutes per aspect. Call render_status with job_id "${j.id}" (wait_seconds up to 50).`));
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "render_status",
  {
    title: "Render status",
    description: "Progress and results of a render job (video paths, QA report, thumbnails). Waits up to wait_seconds for it to finish. Without job_id, lists all jobs.",
    inputSchema: { job_id: z.string().optional(), wait_seconds: z.number().min(0).max(55).optional() },
    annotations: { readOnlyHint: true },
  },
  async (a) => {
    if (!a.job_id) return ok(text(allJobs().map(describeJob).join("\n\n") || "No jobs yet."));
    const j = await waitJob(a.job_id, a.wait_seconds ?? 45);
    if (!j) return fail(new Error(`Unknown job ${a.job_id}`));
    return ok(text(describeJob(j)), ...(j.status === "done" && j.outputs[0]?.thumbnails[0] ? [image(j.outputs[0].thumbnails[0])] : []));
  },
);

/* ------------------------------------------------------------- carousel */

server.registerTool(
  "render_carousel",
  {
    title: "Render a carousel",
    description:
      "Render launchcut/carousel.json to one PNG per slide (Instagram, X) and a PDF (LinkedIn document post), in the product's brand, with custom shots frozen on their payoff frame. Returns a contact sheet to review. Pass slides to re-render only some (no PDF then). Takes about 2-4 s per slide.",
    inputSchema: {
      ...projectArg,
      carousel: z.string().optional().describe("Default launchcut/carousel.json"),
      size: z.enum(["4:5", "1:1"]).optional().describe("Override the file's size"),
      slides: z.array(z.number().int().min(1)).optional().describe("1-based slide numbers to render (preview)"),
    },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const file = filmPath(p, a.carousel ?? "launchcut/carousel.json");
      const errors = lintCarousel(loadCarousel(file), p).filter((i) => i.level === "error");
      if (errors.length) return fail(new Error(errors.map((i) => `${i.scene ?? ""} ${i.message}`).join("\n")));
      const r = await renderCarousel(p, file, { size: a.size, slides: a.slides });
      return ok(text(`${r.files.length} of ${r.count} slides at ${r.size} in ${r.dir}${r.pdf ? `\nPDF for LinkedIn: ${r.pdf}` : ""}\nReview the sheet: is every headline readable at thumbnail size, does each slide carry one idea, does the cover make you swipe?`), image(r.sheet));
    } catch (e) {
      return fail(e);
    }
  },
);

/* ------------------------------------------------------------- project */

server.registerTool(
  "project_status",
  {
    title: "Project status",
    description: "What is in the product's launchcut/ folder: films, custom shots, captured footage and renders.",
    inputSchema: { ...projectArg },
    annotations: { readOnlyHint: true },
  },
  async (a) => {
    try {
      const p = project(a.project_dir);
      const films = readdirSync(p.dir).filter((f) => f.endsWith(".json") && !["brand.json", "tsconfig.json"].includes(f));
      const outs = readdirSync(p.out).filter((f) => f.endsWith(".mp4"));
      return ok(
        text(
          [
            `Project: ${p.root}`,
            `Films: ${films.join(", ") || "none yet"}`,
            `Shots: ${Object.keys(shotFiles(p)).join(", ") || "none yet"}`,
            `Footage: ${readFootage(p).map((f) => `${f.id} (${f.kind})`).join(", ") || "none yet"}`,
            `Renders: ${outs.join(", ") || "none yet"}`,
            `Studio voices: ${(await elevenAvailable()) ? "yes" : "no (local voice)"}`,
          ].join("\n"),
        ),
      );
    } catch (e) {
      return fail(e);
    }
  },
);

await server.connect(new StdioServerTransport());
console.error(`[launchcut] MCP server ${VERSION} ready`);
