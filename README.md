# LaunchCut

**Launch films, teasers and carousels for your product, directed by your own coding agent.**
Free and open source (MIT). Works with Claude Code, Codex, Cursor, Gemini CLI, Antigravity,
VS Code (Copilot), Windsurf and any other agent that speaks MCP.

Video tools that start from a URL only see your landing page. Your coding agent sees the whole
product: every feature, the real copy, the seed data, the design tokens, the fonts. LaunchCut
gives the agent a director's playbook and a render engine, so it can:

- pick the 3-5 moments where your product does something big, and **rebuild those screens as
  animated shots from your real components**;
- write three concepts, score them, and script the best one (hook, story, VO, headlines),
  with every number sourced from the repo;
- take your **design system from the code and the running app**: accent, ink, background, radius,
  logo and **your own font files**, so every video and carousel looks like your product;
- record real flows with a moving cursor, and capture real pages;
- render, look at its own stills, fix what it sees, and check the result against measured targets
  (loudness, stillness, cuts, reading time, blur, speech).

[![LaunchCut's own film: install, ask your agent, get the film. Click to watch.](docs/media/launchcut-film.jpg)](docs/media/launchcut-film.mp4)

*LaunchCut's own launch film (40 s, sound on). Click the picture to watch.*

| Output | Length | For |
|---|---|---|
| **Teaser** | 15-30 s, music-led, 16:9 + 9:16 | X, LinkedIn, Product Hunt gallery, Reels |
| **Launch film** | 30-70 s, narrated, scored | the launch post, the landing page, YouTube |
| **Carousel** | 6-10 slides, 4:5 or 1:1 | LinkedIn (PDF) and Instagram (PNGs) |

![Launch film timeline: Relay, the example app](docs/media/relay-launch-timeline.jpg)
![Carousel: Relay](docs/media/relay-carousel.jpg)

*Made by an agent from the code of [`examples/relay`](examples/relay), a small example app.*

---

## Install and connect (2 commands)

You need **Node 20+** and **ffmpeg** (`brew install ffmpeg`, `sudo apt install ffmpeg` or
`winget install ffmpeg`).

```bash
npm install -g github:raunakpathak20/launchclubai
```

```bash
launchcut setup
```

`launchcut setup` finds the coding agents on your machine (Claude Code, Codex, Cursor, Gemini CLI,
Antigravity, Windsurf), adds the LaunchCut MCP server and skill to each, downloads the browsers it
needs once, and checks ffmpeg. Then restart your agent. In Claude Code, `/mcp` should list `launchcut`.

The install is about 1 GB, most of it the engine for the free local voice.

<details>
<summary>From a clone instead</summary>

```bash
git clone https://github.com/raunakpathak20/launchclubai.git launchcut
```

```bash
cd launchcut && npm install
```

```bash
node bin/launchcut.mjs setup
```

Use `node bin/launchcut.mjs` wherever this README says `launchcut`.

</details>

<details>
<summary>One agent at a time, VS Code, or by hand</summary>

```bash
launchcut setup claude        # or: codex, cursor, gemini, antigravity, windsurf
```

VS Code reads MCP servers per workspace, so point it at your product's repo:

```bash
launchcut setup vscode --project /path/to/your-product
```

Add `--print` to see what it would write without changing anything. `launchcut doctor` checks the
machine again at any time.

The server is a stdio MCP server: `node /path/to/launchcut/bin/launchcut.mjs mcp`. Setup writes
the absolute path of your Node, because apps opened from a dock or start menu often have no
`node` on their PATH.

| Agent | Where | Entry |
|---|---|---|
| Claude Code | command line | `claude mcp add --scope user launchcut -- node /path/to/launchcut/bin/launchcut.mjs mcp` |
| Codex | `~/.codex/config.toml` | `[mcp_servers.launchcut]` with `command = "node"`, `args = ["/path/to/launchcut/bin/launchcut.mjs", "mcp"]`, `tool_timeout_sec = 300` |
| Cursor | `~/.cursor/mcp.json` | `"mcpServers": { "launchcut": { "command": "node", "args": [".../bin/launchcut.mjs", "mcp"] } }` |
| Gemini CLI | `~/.gemini/settings.json` | same as Cursor, plus `"timeout": 300000` |
| Antigravity | `~/.gemini/config/mcp_config.json` (or the path from "Copy Config File Path") | same as Cursor |
| VS Code | `.vscode/mcp.json` | `"servers": { "launchcut": { "type": "stdio", "command": "node", "args": [...] } }` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` | same as Cursor |

The skill (`skills/launchcut/SKILL.md`) is optional: the server also tells the agent how to start.
To add it to a product repo for every agent that reads `.claude/skills` or `.agents/skills`:

```bash
launchcut skill /path/to/your-product
```

LaunchCut writes its cache, voice-overs and music next to the install when that folder is
writable, otherwise to `~/.launchcut`. Set `LAUNCHCUT_HOME` to choose another folder.

</details>

**Voices.** Without any key, a free local voice (Kokoro) narrates and a built-in score plays. For
studio voices, a generated score and the speech check, add `ELEVENLABS_API_KEY` to the server's
`env` in your agent's MCP config.

## Make your launch

1. Start your app (`npm run dev`).
2. In your product's repo, ask your agent:

   > Make a launch film, a teaser and a carousel for this app with LaunchCut. It runs at http://localhost:3000.

The agent reads the playbook, extracts your brand, reads the code, writes concepts and a script,
builds the shots, previews, fixes, renders and runs QA. Everything lands in `launchcut/` in your repo:

```
launchcut/
  brand.json       your design system (edit it if anything is off)
  launch.json      the launch film: concept, claims, scenes
  teaser.json      the teaser
  carousel.json    the carousel
  shots/*.tsx      your screens, rebuilt as animated React shots
  assets/          logo, fonts, captures, recorded flows
  out/             videos, thumbnails, carousel PNGs + PDF, QA reports (git-ignored)
```

Want changes? Talk to the agent: "make the hook about the old way", "shorter teaser", "use the
dark carousel style", "swap the second feature for search". It edits the JSON and re-renders.

## Try it on the example first

Relay is a small support-inbox app with a finished `launchcut/` folder. Copy it anywhere:

```bash
launchcut example
```

```bash
cd relay-example && claude
```

Then ask:

> Render the launch film, the teaser and the carousel in this folder with LaunchCut.

> Now make a new teaser with a different hook.

The videos, carousel PNGs and PDF land in `relay-example/launchcut/out/`. From a clone you can
also run the Relay app itself with `npm run example` (http://localhost:5199).

## Tools the agent gets

| Tool | What it does |
|---|---|
| `get_playbook` | The director's playbook: workflow, hooks, story shapes, script rules, shot craft, carousels, QA targets |
| `list_templates` | 9 film templates with their briefs, voices and music moods |
| `extract_brand` | Design system from code + running app → `launchcut/brand.json`, fonts, logo, a brand sheet |
| `capture_screens` | Screenshots of real routes, with their regions marked for the camera |
| `record_flow` | Records a real interaction (click, type, scroll…) with a moving cursor |
| `new_shot` | Scaffolds a custom animated shot of your UI (desktop or phone) |
| `check_film` | Validates a film or carousel, compiles the shots, flags unsourced numbers |
| `preview` | Contact sheet of stills, plus the reading-time check |
| `render` / `render_status` | Voice-over, score, render per aspect, loudness master, QA, thumbnails |
| `render_carousel` | Carousel PNGs, a LinkedIn PDF and a contact sheet |
| `project_status` | What exists in `launchcut/` |

## Templates

`signature` (the flagship: liquid light, glass, a 3D device), `keynote`, `kinetic`, `editorial`,
`neon`, `pop`, `fix` (before → after), `cinema` and `social` (9:16 captions). Carousels come in
`clean`, `bold` and `dark`, all in your brand.

## Quality targets

Every final render is mastered and checked. The targets come from
[`docs/RESEARCH.md`](docs/RESEARCH.md), with sources:

| Check | Target |
|---|---|
| loudness | -14 LUFS, true peak ≤ -1 dBTP |
| stillness | under 10% still, no hold over 1.5 s (end card excluded) |
| cuts | about 2 hard cuts per 30 s, at most 6 |
| reading | each headline line on screen for letters ÷ 15 + 1 s |
| blur, black, silence | no soft stretch, black gap or dead air |
| speech | the mix says the script (with an ElevenLabs key) |

Run it on any video: `launchcut qa video.mp4`.

## How it compares

[TeaserKit](https://teaserkit.com/) showed that a coding agent makes a better launch video than a
URL-based tool; its free [launch video checklist](https://github.com/Addy2055/teaserkit/tree/main/skills/launch-video-checklist)
(MIT) informed our QA targets. LaunchCut is free and open source, rebuilds your real screens as
animated shots, records real flows, takes your fonts and tokens from your code, and makes
carousels from the same brief. See [`docs/RESEARCH.md`](docs/RESEARCH.md) for the research.

## Development

```bash
npm run studio          # Remotion Studio: the compositions and templates
npm run typecheck
```

```bash
npx tsx agent/dev/call.mts '[["list_templates",{}]]'    # drive the MCP server like an agent
```

See [`AGENTS.md`](AGENTS.md) for how the code is organised.

## License

MIT. Fonts keep their own licenses (SIL OFL for the bundled `@fontsource` families). Your
product's fonts are copied from your own repo or app into your own `launchcut/assets/`.
