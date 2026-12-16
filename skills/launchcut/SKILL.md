---
name: launchcut
description: Make launch assets for the product in this repo with the LaunchCut MCP server - a teaser (15-30 s), a narrated launch film (40-70 s) and a LinkedIn/Instagram carousel, in the product's own design system, built from its real screens and code. Use when the user asks for a launch video, product video, teaser, demo film, promo, Product Hunt video, or a launch carousel.
---

# LaunchCut

LaunchCut is an MCP server (tools named `get_playbook`, `extract_brand`, `new_shot`, `check_film`,
`preview`, `render`, `render_carousel` …). You direct; it renders. Your edge over any video tool is
that you can read this product's code: use the real features, copy, data, fonts and colours, and
never invent anything you could look up.

If the LaunchCut tools are not available, tell the user to connect the server
(`node <launchcut>/bin/launchcut.mjs setup <agent>`, see the LaunchCut README) and stop.

## Steps

1. Call `get_playbook` and follow it. It holds the workflow, the hook library, story shapes,
   script rules, shot craft, carousel format and QA targets.
2. Start the app, then `extract_brand` with `base_url` (and a main route). Check the brand sheet.
3. Read the product: the 3-5 magic moments (input → result), the old way, real numbers with sources.
4. Write three concepts, score them (specific, visual, true, fast, for them), build the best.
5. Custom shots with `new_shot` for the magic moments; `capture_screens` / `record_flow` for real pages and flows.
6. Write `launchcut/launch.json`, `launchcut/teaser.json`, `launchcut/carousel.json`.
   `check_film` each until clean.
7. `preview`, review against the checklist, fix, repeat.
8. `render` (draft, then final) and `render_carousel`. Read the QA report; fix every fail.
9. Report: file paths, lengths, the concept and the other two, the script, claims with sources,
   anything you could not verify.

Always pass `project_dir` = this repo's absolute path.
