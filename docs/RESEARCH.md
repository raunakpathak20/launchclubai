# Research notes: what makes a launch film, a teaser and a carousel great

This is the research behind LaunchCut's director playbook (`agent/PLAYBOOK.md`). It covers the tools
that already exist, the numbers that measured studies report, and the craft rules for script, cuts,
sound, design and carousels. Each section ends with what LaunchCut does about it.

Most public sources on launch videos are vendor or agency blogs. They are useful for patterns, but
their numbers are not independent research. Where a figure comes from a single vendor, it says so.

---

## 1. The tools that exist today

| Tool | What it is | What it lacks |
|---|---|---|
| **TeaserKit** (paid, one-time) | A "director" skill for coding agents, built on HyperFrames (HTML to video). It reads the repo or site for copy, colours, fonts and logo. It scores three concepts, keeps one of 11 house styles, cuts to a human-made song on the beat, adds a sound to every move, and runs a quality gate. Output: 1920x1080 60 fps, plus 9:16 on request. Its free `launch-video-checklist` skill is MIT-licensed. | Closed and paid. One film per brief. It does not rebuild the product's own screens as animated scenes, record real interactions, or make carousels. |
| **Remotion agent skills** (`remotion-dev/skills`) | Teach an agent to write Remotion code correctly: timing, sequencing, transitions, fonts, audio and captions. | They teach the format, not the direction. Story, hooks, pacing and QA are up to you. |
| **HyperFrames** (HeyGen, Apache 2.0) | Renders HTML to video. | It is a renderer, not a director. |
| **Dembrandt** (MIT) | Extracts a live site's design tokens (colours, fonts, spacing, logo) with Playwright, and exports DTCG tokens or a DESIGN.md for agents. | Tokens only. It makes no video. |

**LaunchCut's position:**
- It is free and open source (MIT).
- It is a director and an engine in one.
- It is the only one that **reads the product's code** to rebuild real screens as animated shots, records real flows with a moving cursor, takes the design system from the code *and* the running app, and makes **every launch asset from one brief**: teaser, launch film and carousels.

Sources:
- [TeaserKit repo](https://github.com/Addy2055/teaserkit)
- [TeaserKit](https://teaserkit.com/)
- [Remotion agent skills](https://www.remotion.dev/docs/agents/skills)
- [Dembrandt](https://github.com/dembrandt/dembrandt)

## 2. Length, cuts and stillness: the measured targets

- **Length.** TeaserKit measured 74 widely shared AI-made launch films. 30 s was the most common length and 15 s the next. Agencies recommend 30-60 s for a main launch video (Awesomic), 20-90 s (Motion the Agency), and 60 s for social and 90 s for a homepage hero (Twine). Flowjam reports much better completion at 60 s than at 90 s. Each of these is a vendor figure.
  - **LaunchCut:** the teaser is 15-30 s and the launch film is 40-70 s.
- **Hard cuts.** The best-performing films cut about **2 times per 30 s**, with the first cut around 3.8 s in. More than about 6 per 30 s reads as a slideshow. They *transform things in place* instead: a card becomes the next state, a number rolls, a headline rewrites.
  - **LaunchCut:** most scene changes are animated transitions. QA counts hard cuts per 30 s.
- **Stillness.** Keep frozen time under **10%** of the film, and no hold longer than about 1-1.5 s except the end card.
  - **LaunchCut:** QA measures the still percentage and the longest hold.
- **Loudness.** Feeds play at about **-14 LUFS** integrated, with a true peak at or below -1 dBTP.
  - **LaunchCut:** every final render is mastered with two-pass loudnorm, then checked.
- **Reading time.** A line needs about **letters ÷ 15 + 1 seconds** on screen, counted from when it is fully visible. Leave 0.4 s between two lines that come one after another.
  - **LaunchCut:** QA checks every headline against its scene's on-screen time.

Sources:
- [TeaserKit checklist](https://github.com/Addy2055/teaserkit/tree/main/skills/launch-video-checklist)
- [Awesomic launch video report](https://www.awesomic.com/launch-video-report)
- [Motion the Agency](https://www.motiontheagency.com/blog/product-launch-video-guide)
- [Twine](https://www.twine.net/blog/startup-launch-video/)
- [Flowjam](https://www.flowjam.com/blog/one-minute-launch-video-ship-fast-in-2026)

## 3. The hook (first 2-3 seconds)

- Viewers decide within about 3 seconds, and many feeds play muted. **The hook must work with the sound off** and be readable as a still, because the first frame is also the thumbnail.
- Opening with a **pain point** beats opening with a feature. A pure product hook underperforms in feeds, while a relatable problem or curiosity does better.
- A **curiosity gap** must pay off fast. A 20-second wait in a 35-second video feels manipulative.
- A **bold claim** must be surprising *but believable*. An implausible number triggers scepticism.
- A **pattern interrupt** must connect to the film, or viewers leave when the film turns out to be about something else.
- **LaunchCut:** the playbook gives a hook library (section 4 of the playbook), and every film starts with a `hook` scene that shows the product behind the words.

Sources:
- [Opus: TikTok hook formulas](https://www.opus.pro/blog/tiktok-hook-formulas)
- [CapCut: short-form hooks](https://www.capcut.com/create/short-form-video-hooks)
- [imagine.art: best hooks for video ads](https://www.imagine.art/blogs/best-hooks-for-video-ads-2026)
- [Klap: hook examples](https://klap.app/blog/hook-examples)
- [DEV: the 8-second rule](https://dev.to/cvchelles/the-8-second-rule-why-most-saas-demos-lose-viewers-instantly-2elg)

## 4. Story shape

- The shape that recurs across SaaS launch films: **hook → problem → solution reveal → 3 feature beats → proof → call to action**.
- A 30-second version runs hook, problem, promise, two screens, proof and ask.
- Analyses of 50+ demos say the strongest ones open with the pain, show one benefit per beat rather than everything, and use **before → after** transformations rather than feature lists.
- **LaunchCut:** the playbook asks for three concepts, each with a hook, a moment and a payoff. The agent scores them and builds the best one. Each product scene must show a change.

Sources:
- [Contra: product video structure](https://contra.com/community/kLiYx05n-perfect-product-video-structure-hook-solution)
- [Vidpros: product launch videos](https://vidpros.com/product-launch-video/)
- [DEV: SaaS demo videos that drive signups](https://dev.to/cvchelles/10-saas-demo-videos-that-actually-drive-signups-and-why-most-fail-269c)
- [Moonb: launch videos sorted by format](https://www.moonb.io/blog/product-launch-video)

## 5. Editing: cuts, rhythm and B-roll

- **Cut on action:** cut while something moves, so the motion carries the eye across the cut.
- **Cut on the beat, but not every beat.** It becomes predictable, so skip a beat now and then.
- **J-cuts and L-cuts:** the next scene's sound starts early (J), or the last scene's sound runs over (L). A voice line that crosses a cut ties the two scenes together.
- **Match cuts:** two shots joined by a shared shape, position or motion.
- **Vary the scale:** go from a wide shot to a tight close-up for contrast.
- **B-roll that works for software:**
  - UI macro close-ups;
  - the cursor or a hand doing the action;
  - typing;
  - numbers counting up;
  - data flowing between parts of the UI;
  - kinetic type over a blurred product;
  - the "old way" in chaos (spreadsheets, tabs, sticky notes);
  - device mockups;
  - abstract light and texture behind the type.
- A real screen recording is B-roll too. Changing rhythm, for example from the UI to a browser, holds attention.
- **LaunchCut:**
  - the camera flies between focus points inside one shot (it transforms instead of cutting);
  - `record_flow` makes real cursor clips;
  - the templates hold the kinetic type and abstract light;
  - the playbook lists a B-roll menu per scene type.

Sources:
- [Vimeo: jump cuts, L-cuts and J-cuts](https://vimeo.com/blog/post/guide-to-film-cuts)
- [Descript: 10 video cuts](https://www.descript.com/blog/article/learn-the-10-best-video-cuts-every-pro-editor-should-know)
- [Storyblocks: film editing techniques](https://www.storyblocks.com/resources/tutorials/film-editing-techniques)
- [Moonb: B-roll ideas](https://www.moonb.io/blog/b-roll-ideas)
- [Sovran: B-roll examples for ads](https://sovran.ai/blog/b-roll-examples-8-high-impact-ideas-for-meta-tiktok-ads)

## 6. Sound

- **Choose the music before the storyboard.** Make scene lengths whole beats, and put the big moment on the drop.
- **Use a small kit:** one whoosh for transitions, one impact for landings, one tick or click for small emphasis.
- **Start the whoosh slightly before** the visual change, and **land the hit exactly on the contact frame**. A sound more than about 2 frames off reads as a mistake.
- **Keep UI sounds subtle:** clicks and soft confirmations.
- **LaunchCut:** shots declare `cues` (click, type, success) on exact frames. The templates add whooshes on transitions. With an ElevenLabs key, the score is generated to the film's length; without one, built-in tracks are used.

Sources:
- [Cursa: audio and final rhythm](https://cursa.app/en/page/audio-and-final-rhythm-using-sound-to-support-motion)
- [Pixflow: cinematic transition sounds](https://pixflow.net/blog/enhancing-motion-graphics-with-cinematic-transition-sounds/)
- [TeaserKit checklist](https://github.com/Addy2055/teaserkit/tree/main/skills/launch-video-checklist)

## 7. Carousels (LinkedIn and Instagram)

- **Size:**
  - 1080x1350 (4:5 portrait) is the consensus default, with 1080x1080 as the alternative.
  - The **first slide sets the aspect ratio** for the whole carousel on both platforms.
  - LinkedIn takes a **PDF** document of up to 300 pages and 100 MB.
- **Length:** 5-12 slides is the usual range. Let the content decide: about 6 for a tight point, about 10 for a process.
- **Cover:**
  - It is a hook, not a title: under about 10 words, in large type, and readable as a thumbnail.
  - It opens a gap the next slides close.
- **One idea per slide:**
  - Use 1-2 fonts and 2-3 brand colours.
  - Left-align the text, with generous line spacing and consistent margins.
  - At 1080 wide, keep **headlines at 80 px or more**, with at least a **2:1 ratio** to the body text.
- **Last slide:** one clear call to action.
- **Product launches:**
  - a feature carousel walks the value proposition one slide at a time;
  - a "demo" carousel strings together quick *aha* moments;
  - leading with something useful (a template or framework) beats "We're live".
- **LaunchCut:**
  - The `carousel` format: the agent writes `launchcut/carousel.json` with slides (cover, problem, feature, steps, stat, quote, compare, cta).
  - Feature slides embed the same custom shots and captures as the films, frozen on their payoff frame.
  - It renders PNGs at 1080x1350 or 1080x1080, plus a PDF for LinkedIn.

Sources:
- [Oktopost: LinkedIn carousel PDF best practices](https://www.oktopost.com/blog/linkedin-carousel-pdf-best-practices/)
- [contentin.io: LinkedIn carousel size](https://contentin.io/blog/linkedin-carousel-size/)
- [Metricool: Instagram carousels](https://metricool.com/instagram-carousels/)
- [trymypost: carousel hook design](https://www.trymypost.com/blog/instagram-carousel-hook-design-principles-2026)
- [usevisuals: typography hierarchy](https://usevisuals.com/blog/typography-hierarchy-social-media-posts)
- [Postnitro: SaaS feature carousels](https://postnitro.ai/blog/post/saas-product-announcements-feature-carousels)

## 8. Design systems: getting the brand right

- **Where tokens live:**
  - **Tailwind v4:** CSS variables in `@theme {}`.
  - **Tailwind v3:** `tailwind.config.*`. Resolve it rather than copy it by hand, because `extend` merges change the values.
  - **Elsewhere:** `:root` custom properties, theme files (`theme.ts`, MUI and Chakra themes), shadcn variables (`--primary`, `--background`, often in HSL or OKLCH), and fonts through `next/font`, `@fontsource` or `@font-face`.
- **The standard format:** the W3C **DTCG** format (`$value`, `$type`) reached its first stable version, 2025.10.
- **Live extraction** (Dembrandt's approach):
  - read computed styles in a real browser;
  - weight colours by context: `logo` and `brand` 5, `primary` and `cta` 4, `hero` 3, `button` 3, `card` 2, `nav` 1;
  - keep only font families with real usage share.
- **LaunchCut:** `extract_brand` combines both. It reads tokens from the code (Tailwind, CSS variables, fonts, logo files) and computed styles from the running app (background, ink, accent from primary buttons, font families by usage, radius and shadow). It writes `launchcut/brand.json`, copies local font files and the logo into `launchcut/assets/`, and every film and carousel uses them, including **the product's own font**.

Sources:
- [camoa: Tailwind tokens](https://camoa.github.io/dev-guides/design-systems/tailwind-tokens/)
- [camoa: W3C design tokens format](https://camoa.github.io/dev-guides/design-systems/tailwind-tokens/w3c-design-tokens-format)
- [Hyvä: design token formats](https://docs.hyva.io/hyva-themes/working-with-tailwindcss/design-tokens/formats.html)
- [Dembrandt](https://github.com/dembrandt/dembrandt)

## 9. Agent integration

- **Tool design.** Build tools for agents, not as thin API wrappers. Use a few well-scoped tools, and write descriptions like instructions for a new teammate. Then iterate with real tasks.
  - [Anthropic: writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
- **MCP config per client:**
  - **Claude Code:** `claude mcp add`.
  - **Codex:** `~/.codex/config.toml`, a `[mcp_servers.<name>]` table, or `codex mcp add <name> -- <cmd>`.
  - **Cursor:** `.cursor/mcp.json` or `~/.cursor/mcp.json`.
  - **Gemini CLI:** `~/.gemini/settings.json` or `.gemini/settings.json`, under `mcpServers`.
  - **Antigravity:** `~/.gemini/config/mcp_config.json`, or `.agents/mcp_config.json` in the workspace, under `mcpServers`.
  - **VS Code / Copilot:** `.vscode/mcp.json`, under `servers`.
  - **Windsurf:** `~/.codeium/windsurf/mcp_config.json`.
  - Sources: [Codex MCP](https://developers.openai.com/codex/mcp), [Cursor MCP](https://cursor.com/docs/mcp), [Gemini CLI MCP](https://github.com/google-gemini/gemini-cli/blob/main/docs/tools/mcp-server.md), [Antigravity MCP](https://antigravity.google/docs/mcp)
- **Agent Skills** (`SKILL.md`) are an open standard that Claude Code, Codex, Gemini CLI, Cursor, Antigravity, Copilot and others read.
  - **Folders:** `.claude/skills/` (Claude Code), `.agents/skills/` (shared by several agents), `~/.codex/skills/`, `.github/skills/`.
  - **LaunchCut** ships the playbook as a skill, plus an `AGENTS.md`.
  - Sources: [agentskills.io](https://agentskills.io), [Simon Willison on Agent Skills](https://simonwillison.net/2025/dec/19/agent-skills)

## 10. Design craft: what makes a frame look expensive

These are the rules the templates and carousels follow, and what an agent should keep when it
designs its own shots.

- **Colour: one accent, used sparingly.** The 60-30-10 rule (borrowed from interior design) gives
  about 60% of the area to a neutral base, 30% to a secondary colour (text, panels, navigation) and
  10% to the accent, reserved for the key action or the word that matters. Treat the split as a
  guide to visual weight, not a pixel count.
  - **LaunchCut:** `highlight` puts one phrase per headline in the accent; carousels use the
    accent for the kicker, the highlight, the CTA and the progress bar, and nothing else.
- **Type: tighter as it gets bigger.** White space looks larger as type grows, so display sizes
  need negative tracking (about -1% to -3%; CSS -0.025em to -0.05em), while body text stays at 0.
  Text faces used at display sizes need more tightening than display cuts. Kerning matters more
  than global tracking at those sizes.
  - **LaunchCut:** headlines are set at -0.035em with weights around 680-720 and a line height
    of about 1.04; body text stays at normal tracking, 1.35-1.4 line height.
- **Motion: decelerate in, accelerate out, short.** Entrances ease out (decelerate). Component
  animations sit around 150-300 ms (Fluent's standard is 250 ms; Atlassian uses 50-150 ms for small
  interactions and 250 ms for a modal); large reveals get longer. Exits are faster than
  entrances. Ease-in and ease-in-out feel sluggish unless they are short.
  - **LaunchCut:** `appear()` and `p01()` use an ease-out curve; shot actions run 6-20 frames
    (200-670 ms at 30 fps); the camera's moves between focus points last about 22 frames.
- **The real UI is the hero.** Agency roundups of SaaS launch and feature-release videos name
  "animated explainer with real UI" as the workhorse format, because it stays true to the product
  and is easy to update. Abstracted UI (simplified panels and shapes) is a trend, but it loses
  the "this is real" signal.
  - **LaunchCut:** custom shots rebuild the real screens from the product's own components and
    seed data; captures and recorded flows show the running app.

Sources:
- [UX Planet: the 60-30-10 rule](https://uxplanet.org/the-60-30-10-rule-a-simple-way-to-creating-catchy-user-interfaces-e9e2cf957213)
- [freeCodeCamp: the 60-30-10 rule in design](https://www.freecodecamp.org/news/the-60-30-10-rule-in-design/)
- [Google Fonts: tracking](https://fonts.google.com/knowledge/glossary/tracking_letter_spacing)
- [Fonts.com: spacing display type](https://myfonts.com/pages/fontscom-learning-fontology-level-2-display-typography-spacing-display-type)
- [Tailwind CSS: letter-spacing](https://tailwindcss.com/docs/letter-spacing)
- [Material Design: duration and easing](https://m1.material.io/motion/duration-easing.html)
- [Microsoft Fluent: timing and easing](https://learn.microsoft.com/en-us/windows/apps/design/motion/timing-and-easing)
- [Atlassian Design: motion](https://atlassian.design/foundations/motion)
- [web.dev: choosing the right easing](https://web.dev/articles/choosing-the-right-easing)
- [Flowjam: SaaS launch video guide](https://www.flowjam.com/blog/saas-launch-video)
- [Advids: SaaS feature release video styles](https://advids.co/blog/saas-feature-release-video-styles)
