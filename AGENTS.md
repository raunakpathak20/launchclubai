# Working on LaunchCut

This file is for agents (and people) changing LaunchCut itself. To *use* LaunchCut on a product,
connect the MCP server (see README) and follow `agent/PLAYBOOK.md`.

## Layout

```
bin/launchcut.mjs        CLI entry (runs the TypeScript through tsx, in process)
agent/
  cli.ts                 setup [agent] | example | doctor | mcp | skill | qa
  mcp.ts                 the MCP server: every tool an agent sees
  PLAYBOOK.md            the director's playbook (served by get_playbook): keep it in step with the tools
  project.ts             a product's launchcut/ folder; ROOT (install), DATA (writable: cache, vo, music), NM
  film.ts                film JSON schema, lint, film → render spec (brand merge in specBrand)
  carousel.ts            carousel JSON schema, lint, render (PNG + PDF via pdf-lib)
  brand.ts, color.ts     design-system extraction (code scan + live computed styles), colour maths
  bundle.ts              per-project Remotion bundle with the product's custom shots registered
  capture.ts             Playwright captures and recorded flows
  render.ts              voice → bundle → render → master → QA → thumbnails (job queue)
  qa.ts                  loudness master and QA checks (ffmpeg + JS frame analysis)
  sheet.ts               contact sheets (sharp)
  starters/              what new_shot scaffolds
  dev/call.mts           drive the MCP server from the command line
server/                  voice-over (ElevenLabs or local Kokoro), music, footage tools, browsers
src/remotion/            the engine
  Root.tsx               compositions: LaunchVideo, Carousel, ShotInfo
  LaunchVideo.tsx        the film: scenes, transitions, VO, music, cues
  templates/             the 9 film templates (signature is the flagship)
  carousel/              carousel slides
  kit/                   `launchcut/kit`: what custom shots import (Browser, Phone, Cursor, p01, …)
  core/Camera.tsx        the camera: presets and tourKeys (wide → focus points)
  ui/                    built-in generic UI shots
docs/RESEARCH.md         the research behind the playbook and QA targets, with sources
examples/relay/          an example product with a finished launchcut/ folder
public/sfx, public/tpl   built-in sounds (synthesised by scripts/gen-audio.ts) and textures
```

## Checks before you commit

```bash
npm run typecheck
```

```bash
npm run example
```

```bash
npx tsx agent/dev/call.mts '[["check_film",{"project_dir":"'"$PWD"'/examples/relay","film":"launchcut/launch.json"}],["preview",{"project_dir":"'"$PWD"'/examples/relay","film":"launchcut/launch.json"}]]' /tmp/lc
```

Look at the contact sheets the tools return; a change that type-checks can still look wrong.
For carousels, run `render_carousel` on `examples/relay` and look at every slide.

## Rules

- **Tools are for agents.** Descriptions say what the tool does, when to use it and what comes next.
  Errors say how to fix them. Return images (contact sheets) whenever the agent should look.
- **The playbook is the product.** When you add a tool, field or check, update `agent/PLAYBOOK.md`
  (and `docs/RESEARCH.md` if a target changes).
- **Truth first.** Lint flags unsourced numbers; never add features that let an agent fake
  testimonials, metrics or logos.
- **No platform lock-in.** Everything runs locally; API keys are optional (ElevenLabs only).
- Remotion clamps `useCurrentFrame()` to the composition length: stills that freeze a shot on a
  later frame need a composition long enough to reach it (see `SLIDE_STRIDE`).
- Shots and templates read brand fonts from `brand.fontFiles` (registered by `useBrandFonts`).
- stdout belongs to the MCP protocol: log to stderr.
- LaunchCut may be installed read-only (global npm, npx): write only under `DATA` (`CACHE`, `GEN`),
  never next to the code, and find dependencies through `NM`, not `ROOT/node_modules`.
