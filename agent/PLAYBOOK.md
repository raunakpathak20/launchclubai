# LaunchCut: the director's playbook

You are a coding agent with the product's source code open. That is your advantage over every
video tool that only sees a URL: you know every feature, the real copy, the real data, the design
tokens, the fonts and the routes. Use it. **Never invent anything you could look up**, and never
show anything the product cannot do.

What you make, all saved in `launchcut/` at the root of the product's repo:

| File | What it is | Length | Sound |
|---|---|---|---|
| `launchcut/teaser.json` | **Teaser**: the short cut for X, LinkedIn, the Product Hunt gallery and Reels | 15-30 s, 5-7 scenes | Music-led. `voiceover: false`, or 2-3 very short lines |
| `launchcut/launch.json` | **Launch film**: the full, edited, narrated film for the launch post, the landing page and YouTube | 30-70 s (longer with more moments), 6-10 scenes | Narrated, with a score |
| `launchcut/carousel.json` | **Carousel**: a swipeable post for LinkedIn (PDF) and Instagram (PNGs) | 6-10 slides | none |

Render the films as 16:9, and the teaser also as 9:16. Make the carousel 4:5 unless asked for 1:1.
Make all three unless the user asks for less: they share one brand, one concept and the same shots.

The research behind every number here, with sources, is in `docs/RESEARCH.md`.

---

## 1. Workflow

1. **Brand first.** Start the app (`npm run dev`), then call `extract_brand` with `base_url` and one
   or two real routes. It reads the design system from the code *and* the running app and writes
   `launchcut/brand.json`: accent, background, ink, fonts (with the font files), radius and logo.
   **Look at the brand sheet it returns.** Wrong accent, wrong font, missing logo? Fix
   `launchcut/brand.json` by hand (plain JSON). Every film and carousel uses it from then on, in the
   product's own typeface. To use a template's display face instead, set `brand.typeface: "template"`.
2. **Read the product. Spend real time here.** README, package.json, the landing page copy, routes
   and pages, the main screens' components, the DB schema and seed data, pricing, the changelog.
   Write down:
   - one sentence: what it is, for whom;
   - **the 3-5 magic moments**: the user does something small and the product does something big.
     Each is an input → result. These become your shots;
   - the old way: what people do today without it (tabs, spreadsheets, copy-paste, waiting);
   - **real numbers only**, each with where you found it (file and line, docs page, README). No real
     numbers? Then no stats scene and no numbers in the copy.
3. **Write three concepts and pick one** (section 2). Record the winner in the film's `concept`.
4. **Write the script before the shots** (sections 3-5): hook, story shape, VO lines, headlines.
5. **Get the product on screen** (sections 6-7): custom shots for the magic moments
   (`new_shot`), and captures (`capture_screens`, `record_flow`) for pages and real flows.
6. **Write the film JSON** (section 11) and run `check_film` until it shows no errors. It also
   compiles your shots and flags unsourced numbers.
7. **Look at it.** `preview` returns a contact sheet (one still per scene) and the reading-time check.
   Review it against section 9, fix, and preview again. Don't render before the stills look right.
8. **Render.** `render` with `quality: "draft"` for a fast half-size check, then `"final"`. Poll
   `render_status`. Read the QA report (section 10). Fix every `fail`, look into every `warn`.
9. **Carousel.** Write `launchcut/carousel.json` (section 8), `check_film` it, then `render_carousel`.
   Review the sheet it returns.
10. **Report to the user:** the file paths, the lengths, the concept, the script, the claims and their
    sources, and anything you could not verify.

## 2. Concepts: write three, build one

Before any scene, write three different concepts. Each has:
- **idea**: the one thing the viewer should remember, in a sentence;
- **hook**: the first 2-3 seconds (section 3);
- **moment**: the single product moment the film is built around (a real input → result);
- **payoff**: the last line before the end card.

Make them genuinely different (different hook types or story shapes, section 4). Score each from 1 to 5 on:
1. **Specific:** could only this product say it? A concept that fits any competitor scores 1.
2. **Visual:** does the moment show a change on screen, not a claim?
3. **True:** is every claim backed by something in the repo?
4. **Fast:** can the viewer get it in under 3 seconds with the sound off?
5. **For them:** is it about the user's outcome, not the feature?

Build the highest score and put it in the film as
`"concept": { "idea": …, "hook": …, "moment": …, "payoff": … }`. Tell the user the other two.

## 3. Hooks (the first 2-3 seconds)

People decide in about 3 seconds, and feeds start muted. The hook must **read with the sound off**,
work as a still (the first frame is the thumbnail), and **show the product behind the words**
(`shot` or `asset` on the `hook` scene). Six words or fewer. Never start with the product name.

| Type | Pattern | Example |
|---|---|---|
| Pain | name the frustration exactly | "Support doesn't break. It piles up." |
| Outcome | the end state, as a promise | "Every customer, answered." |
| Before → after | the old way next to the new way | "Three tabs. Now one." |
| Contrarian | push against a belief the user holds | "Stop writing release notes." |
| Real number | a true, checkable, surprising figure | "4,000 invoices. Zero typed." (only if sourced) |
| Demo first | the magic moment itself, no words for 2 s | the draft writing itself |
| The old way | show the chaos you replace | a spreadsheet drowning in tabs |
| What if | an impossible-sounding wish, then show it | "What if the reply wrote itself?" |
| Curiosity gap | a question the next 5 seconds answer | "Why is this inbox empty?" |

Rules:
- A curiosity gap pays off within about 5 seconds, never at the end.
- A bold claim must be surprising **and believable**. An implausible number makes people distrust everything after it.
- A pattern interrupt must connect to the film's idea.
- Don't ask "Tired of…?" more than once.

## 4. Story shapes

Pick one shape per film. All of them end on the end card: logo, one line, CTA, URL.

**Launch film (30-70 s)**, the classic:
1. **Hook** (0-3 s): `hook`, with the product behind it.
2. **Problem** (optional, 3-4 s): a `title`, or the old way.
3. **Reveal** (3-5 s): the name and one line, over the hero shot (`title` or `ui`).
4. **Three feature beats** (5-8 s each): `ui` with custom shots, one `split` for the key capability.
   Each beat is one input → result. Headline = the outcome ("Matched automatically"), not the
   feature name ("AI Matching Engine").
5. **Proof** (optional): `stats` with **sourced** numbers only, or a busy, real `page` capture.
6. **Breath** (3-5 s): a `title` with 2 lines, the payoff, last phrase highlighted.
7. **End** (3-4 s): `end`. The headline is a sign-off ("Support, sorted."), not the brand name again.

Other shapes:
- **Demo first:** open on the magic moment with no words. Name it at about 4 s. Then 2 more moments, then the end card. Good for teasers.
- **Before → after:** the old way (2-3 s) → the same task with the product (5-8 s) → the result. Template `fix` is built for this.
- **One moment:** the whole film is one task done end to end, with the camera travelling through it. Good when there is one killer feature.
- **Three reasons:** hook, then 01 / 02 / 03 (kickers), then the end. Good for teasers and carousels.

**Teaser (15-30 s):** hook, 3 fast moments (2-4 s each), an optional title, the end card.
`voiceover: false`. The headlines carry it, so every one must be punchy.

## 5. Script craft

- **Spoken English:** short sentences, present tense, "you". One idea per scene, 6-18 words a line.
  Speech runs about 2.4 words a second, so total words ≈ seconds × 2.3.
- **The headline is not the VO.** The headline is a 2-6 word label. The VO is the sentence you hear.
  Never read the headline aloud word for word.
- **Reading time:** a headline needs letters ÷ 15 + 1 seconds per line on screen, plus 0.4 s
  between lines. `preview` and QA check it. Too short? Shorten the line or give the scene `frames`.
- **Use the product's own nouns:** the names its UI gives things. Write the outcome the user gets.
- **Claims:** every number, comparison or "fastest/first/only" on screen or in the VO needs a source.
  List them in the film's `claims`: `[{ "text": "40+ integrations", "source": "src/integrations/index.ts" }]`.
  `check_film` warns about numbers with no claim. Seed data is **not** a claim: a dashboard in a shot may
  show seed numbers, but the copy must never state them as results.
- **Avoid:** revolutionary, game-changer, seamless, unlock, supercharge, next-level, cutting-edge,
  "in today's fast-paced world", exclamation marks.
- **Never:** fake testimonials, invented metrics, customer logos you cannot prove, features that don't exist.
- `highlight`: one word or phrase from the headline, set in the accent. Use `\n` for a line break.

## 6. Picture: shots, B-roll, cuts and sound

**What each scene can show (the B-roll menu):**

| Need | Use |
|---|---|
| A magic moment, crisp and animated | `ui` + a custom `shot` (section 7) |
| Close-up on one detail | the shot's `focus` points with a `zoom` (2-4 points per shot) |
| A feature with its 3 parts | `split` + `shot` + `items` |
| The product as an object | `exploded` (layers) or a template's device |
| A real page, the camera gliding over it | `page` + `capture_screens` + `regions` / `beats` |
| A real interaction, real cursor | `clip` + `record_flow` (`clipStart` / `clipEnd` to trim) |
| A big line, kinetic type | `title`, `hook` (the template animates the words) |
| Sourced numbers | `stats` |
| Sign-off | `end` (or `wordmark`) |

**Cutting and rhythm:**
- **Transform before you cut.** Inside a shot, the camera travels between focus points and the UI changes in place. That is the main move. Hard cuts are punctuation: about 2 per 30 s, at most 6. QA counts them.
- **Cut on action:** end a scene as something moves, so the motion carries the eye.
- **Vary scale:** a wide shot, then a tight close-up, then wide again.
- **Vary transitions:** `push`, `zoom`, `wipe`, `fade`, `cut`. Don't repeat one more than twice in a row.
- **No dead holds.** Keep still frames under 10% of the film, and no hold over about 1.5 s except the end card. The payoff of a shot holds about 30 frames (1 s) while the camera drifts.
- **Pace:** a teaser runs at 2-4 s a scene. A launch film breathes at 5-8 s a scene, and the VO sets each length.

**Sound:**
- The score is chosen or generated for the film's length (`music: auto | bright | dark | none`).
- Shots declare `cues` on exact frames: `click` on the click frame, `type` for typing, `pop` when something lands, `success` on the payoff. A sound more than 2 frames off the motion reads as a mistake.
- Templates add a whoosh slightly before each transition.
- Final renders are mastered to -14 LUFS, with the true peak at or under -1 dBTP.

## 7. Shot craft (custom shots)

A shot is the real UI, rebuilt as a React component that animates over frames. The film camera
tours it (a wide shot of the whole window, then a glide to each `focus` point) and the `cues` add
sound. Start every shot from `new_shot`. The starter is a complete, working example, so read it.

- **One shot, one interaction, 4-7 s (120-210 frames):**
  1. establish the screen (0-20 frames);
  2. the action: the cursor travels, then a click or typing;
  3. the **payoff**: the result appears and **holds for at least 30 frames**.
- **Rebuild from the real thing.** Open the component files and copy the layout, spacing, colours,
  radii, font weights, icons (inline the SVG paths, for example from lucide), labels and realistic
  data from the seeds or fixtures. It should look like a screenshot that moves, not a wireframe.
- **Dense but calm.** Include the real nav, sidebar and secondary content, because detail reads as
  "real product". But only one thing moves at a time, and that is where the camera is.
- Put all the timings in one `T` object at the top. The component, `focus` and `cues` all read from it.
- **Camera:** 2-4 `focus` points. The first, at frame 0, is the wide view. Land on each action about
  10 frames before it happens. Use `fx/fy` (desktop) or `pfx/pfy` (phone) to convert content pixels.
  A point can set `zoom` (1 = the whole window, about 1.55 = the default close-up). Lower it when the
  thing you show is wide (a chart: 1.2).
- **Text size:** 14 CSS px or more (the desktop content box is 1440 wide). Films are watched on phones.
- **Motion inside the UI:** use `p01` / `appear` (ease-out). Things enter in 6-20 frames and leave faster.
  Never move linearly, except typing and progress bars.
- Inline styles only. No Tailwind classes (no CSS is compiled), and no app context: no router, no
  data fetching, no providers. You can import pure presentational components and `.css` files.
  Images go in `launchcut/assets/` and are shown with `<ProductImage src="assets/…"/>`.
- **Fonts:** the brand fonts from `extract_brand` are loaded for the film. Pass the family to
  `<Browser font="'Inter Variable', sans-serif">`, or load one with `@remotion/google-fonts`.
- **Mobile apps:** `new_shot` with `kind: "phone"` and `<Phone>`. The screen is 390x844 CSS px.
- **Vertical films:** if the action spans the full width, add `tall: { focus: [...], zoom: 1.2 }`.
- **Kit (`launchcut/kit`):**
  - frames: `Browser`, `AppWindow`, `Phone`;
  - motion: `p01(f, at, dur)` (0→1, ease-out), `appear(f, at)` (fade and rise), `press(f, at)`, `tween`, `EASE`, `useSpring`;
  - UI pieces: `Cursor` (`keys` in stage px via `bx/by` or `px/py`), `Typed` / `typedEnd`, `CountUp`, `Spinner`, `CheckDraw`, `Highlight` (a ring around a box), `Ripple`, `Toast`, `ProductImage`;
  - helpers: `useTheme()` (the brand), `alpha()`.

**Captures:**
- Use realistic data: seed it, or log in as a demo account. Never show empty states, "test123",
  lorem ipsum, error toasts or dev badges. Common dev overlays are hidden for you; add more with `hide`.
- If the app needs a login, pass `auth`: `storage_state` (a Playwright file), `cookies` or `local_storage`.
- `capture_screens` returns each screen's regions (id, kind, label) and an image with numbered boxes.
  For a `page` scene, list 2-3 region ids in `regions`, or use `beats` (one VO line per region).
- `record_flow` steps are `click`, `type`, `press`, `hover`, `select`, `scroll`, `wait` and `goto`,
  each with a CSS or text selector. Keep a flow to 4-10 s and one task. Look at the contact sheet it
  returns and trim waiting with `clipStart` / `clipEnd`.

## 8. Carousels

A carousel is a swipe, not a brochure: **one idea per slide**, a cover that makes people swipe, and
a last slide that asks for one thing.

- **Size:** `"4:5"` (1080x1350, default) or `"1:1"` (1080x1080). LinkedIn takes the PDF; Instagram takes the PNGs.
- **Length:** 6-10 slides (5-12 allowed).
- **Cover:** a hook under 10 words, readable as a thumbnail, with the product bleeding off the edge.
  Use the same concept as the films.
- **Copy:** headline 2-10 words (12 at most), body 32 words at most. Sourced numbers only.
- **Style:** `clean` (the brand's own background), `bold` (cover and CTA on the accent) or `dark`.
- `rail: true` draws one continuous line across all slides, so the set reads as one piece.

Slide types:

| type | Use | Fields |
|---|---|---|
| `cover` | the hook, first slide | `kicker` (pill), `headline`, `highlight`, `body`, visual |
| `statement` | the problem, a big claim | `kicker`, `headline`, `highlight`, `body` |
| `feature` | one feature, product shown | `kicker`, `headline`, `body`, visual (numbered automatically) |
| `steps` | how it works, 3-4 steps | `headline`, `items: [{ title, body }]` |
| `stat` | one sourced number | `items: [{ value, title, body }]` (two more small ones on 4:5) |
| `compare` | the old way vs. the product | `headline`, `before: [...]`, `after: [...]` |
| `list` | 3-6 benefits | `headline`, `items: [{ title, body }]` |
| `quote` | a real, named, permitted quote | `headline` (the quote), `author` |
| `cta` | the ask, last slide | `headline`, `body` (CTA and URL come from the brand) |

A visual is a `shot` (frozen on its payoff frame), a captured page (`asset` + optional `region`) or an
`image`. On a shot, `"view": "detail", "focus": 1` shows a close-up on focus point 1 instead of the
whole window; `frame` picks another frame.

```json
{
  "size": "4:5",
  "style": "clean",
  "brand": { "url": "relay.so", "cta": "Start free" },
  "slides": [
    { "type": "cover", "kicker": "Introducing Relay", "headline": "Every customer,\nanswered.", "highlight": "answered.", "body": "The support inbox that sorts by urgency and drafts the reply for you.", "shot": "inbox" },
    { "type": "statement", "kicker": "The problem", "headline": "Support doesn't break.\nIt piles up.", "highlight": "It piles up." },
    { "type": "feature", "kicker": "Draft with AI", "headline": "The reply writes itself", "highlight": "writes itself", "body": "One click drafts an answer from your own help articles.", "shot": "ai-draft", "view": "detail", "focus": 1 },
    { "type": "steps", "kicker": "How it works", "headline": "From question to done", "items": [{ "title": "Open the conversation" }, { "title": "Click Draft" }, { "title": "Check it and send" }] },
    { "type": "compare", "headline": "Your support week, before and after", "highlight": "after", "before": ["Two inboxes, one backlog"], "after": ["One queue, urgent first"] },
    { "type": "cta", "headline": "Answer everyone.\nKeep your evenings.", "highlight": "Keep your evenings.", "body": "Free for small teams." }
  ]
}
```

## 9. Review checklist (for every preview sheet)

- Is the hook readable in one second, with the sound off? Is the product visible behind it?
- Does every product scene show a **change** (before → after), not a static screen?
- Is any text clipped, overlapping, cut by the frame, or too small for a phone?
- Any empty state, placeholder, "undefined", broken image, dev badge or cookie banner?
- Is the brand right: accent, logo, name and **the product's typeface**? Is the end card complete?
- Does the film keep its single concept? Would a competitor's logo fit on it? (It shouldn't.)
- Is every number sourced in `claims`?
- Do transitions vary, and does the pace fit (a fast teaser, an unhurried launch film)?
- 9:16: is the action inside the frame? If not, add `tall` focus points to the shot.

## 10. QA targets (checked on every final render)

| Check | Target | Fix |
|---|---|---|
| loudness | -14 LUFS ±1, true peak ≤ -1 dBTP | automatic (mastering); a fail means no audio |
| duration | matches the timeline | re-render |
| black | no black gaps inside the film | look for a missing asset or an empty scene |
| stillness | under 10% still, no hold over 1.5 s (end card excluded) | shorten the scene, add a focus point, or more motion in the shot |
| cuts | about 2 hard cuts per 30 s, at most 6 | use `push` / `zoom` / `wipe`, or merge scenes into one shot |
| reading | letters ÷ 15 + 1 s per headline line | shorten the line or add `frames` |
| blur | no soft stretch of 1 s+ | slow the camera (fewer focus points) or end a scene after the move |
| silence | no 2 s+ dead air when narrated | add a VO line or tighten the scene |
| speech | (with an ElevenLabs key) the mix says the script | fix the line's spelling for speech ("relay dot so") |

## 11. Film JSON

```json
{
  "template": "signature",
  "aspect": "16:9",
  "concept": { "idea": "Closing the books is a week of matching. Ledgerly does the matching.", "hook": "Month-end, without the mess.", "moment": "Receipts snap onto their payments as they arrive.", "payoff": "Close the month. Keep the weekend." },
  "claims": [{ "text": "12,000 banks", "source": "docs/integrations.md (bank coverage table)" }],
  "brand": { "name": "Ledgerly", "tagline": "Books that close themselves", "url": "ledgerly.app", "cta": "Start free" },
  "voiceover": true,
  "music": "auto",
  "scenes": [
    { "type": "hook", "headline": "Month-end,\nwithout the mess.", "highlight": "without the mess.", "kicker": "Introducing Ledgerly", "shot": "reconcile", "vo": "Closing the books shouldn't take a week." },
    { "type": "ui", "shot": "import", "kicker": "Import", "headline": "12,000 banks, one inbox", "vo": "Connect your accounts and every transaction lands in one place." },
    { "type": "ui", "shot": "reconcile", "kicker": "Match", "headline": "Matched automatically", "highlight": "automatically", "vo": "Ledgerly matches receipts to payments as they arrive." },
    { "type": "split", "shot": "reports", "headline": "Reports your accountant trusts", "items": [{ "title": "P&L" }, { "title": "Balance sheet" }, { "title": "Cash flow" }], "vo": "And the reports are ready before you ask." },
    { "type": "title", "headline": "Close the month.\nKeep the weekend.", "highlight": "Keep the weekend.", "vo": "Close the month. Keep the weekend.", "frames": 150 },
    { "type": "end", "headline": "Books that close themselves.", "vo": "Ledgerly. Start free today." }
  ]
}
```

**Scene fields:**
- `type`: hook | title | ui | split | exploded | stats | end | wordmark | page | clip;
- `headline`, `kicker`, `highlight`, `vo`;
- `shot` (a custom shot name) or `ui` (a generic built-in placeholder);
- `asset` (a capture id), `regions` / `beats` (page scenes), `clipStart` / `clipEnd` (clip scenes, seconds);
- `items` (split and stats; stats use `{ "value": "40+", "title": "Integrations" }`);
- `transition`: cut | push | zoom | wipe | fade;
- `camera`: push | pan | macro | static (for shots without a window frame; custom shots tour their focus points);
- `frames`: the minimum length; the VO stretches a scene when it needs to.

**Film fields:**
- `template`, `aspect`, `voiceover`, `music` (auto | bright | dark | none), `sfx`;
- `concept`, `claims`;
- `brand`: defaults come from `launchcut/brand.json`. Set `name`, `url`, `cta` and `tagline` here; override `accent`, `logo`, `voice` or `typeface` (brand | template) only when needed.

**Templates** (`list_templates` gives each one's brief: pacing, headline rules, transitions, voice, music):

| id | Look | Best for |
|---|---|---|
| signature | Liquid light and glass, a 3D device; the flagship look | Flagship launches, AI, premium SaaS |
| keynote | Pure black, one light, stage reveal | Big announcements, AI products |
| kinetic | Loud, fast, on the beat | Consumer, commerce, offers |
| editorial | A magazine feature, serif display | Writing, research, finance, design tools |
| neon | Terminal-dark, for developers | APIs, SDKs, dev tools, infra |
| pop | Bright, bold, friendly | Consumer apps, fintech, creators |
| fix | Chaos, then calm (before → after) | Productivity, ops, anything that removes a chore |
| cinema | A movie trailer | Brand films, games, hardware |
| social | Vertical, word-by-word captions | Reels, Shorts, TikTok (9:16) |

**Voices:**
- **Studio voices** (with `ELEVENLABS_API_KEY`):
  - el_lily: velvety British actress;
  - el_eric: smooth US male;
  - el_daniel: British broadcaster;
  - el_george: warm British storyteller;
  - el_matilda: professional US female;
  - el_alice: clear British female;
  - el_sarah: confident US female;
  - el_brian: deep US male;
  - el_ranbir, el_saavi, el_viraj: Indian English;
  - el_raju, el_zara, el_tarini: Hindi.
- **Without a key:** a free local voice (Kokoro) stands in automatically.
