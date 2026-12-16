/**
 * What each template is, for the gallery and for the planner. No React here: the server imports it.
 * `brief` is given to the model that writes the plan, so the story is cut for the template's look.
 */
import type { Aspect, TemplateId, VoiceId } from "../types";

export type TemplateMeta = {
  id: TemplateId;
  name: string;
  tagline: string;
  description: string;
  bestFor: string;
  fonts: string;
  opener: string;
  /** Default aspect for this template (the user can still pick any). */
  aspect: Aspect;
  voice: VoiceId;
  /** Music mood in server/music.ts MOODS. */
  mood: string;
  /** Swatches shown on the gallery card. */
  swatch: [string, string, string];
  brief: string;
  /** Premium templates are part of the paid plan (shown with a badge in the gallery). */
  tier?: "premium";
};

export const TEMPLATE_META: TemplateMeta[] = [
  {
    id: "signature",
    name: "Signature",
    tagline: "The flagship film.",
    description: "Liquid light and glass. A braided ribbon of light paints the opener, the headline pulls into focus word by word in silver and moving chrome, and your product floats in a graphite device with a slow 3D camera, ambient light and a floor reflection. Cuts refract through glass.",
    bestFor: "Flagship launches, AI models, funding news, premium SaaS, hardware",
    fonts: "Inter Display",
    opener: "Light ribbon → rack-focus headline",
    aspect: "16:9",
    voice: "el_lily",
    mood: "signature",
    swatch: ["#05060A", "#E9E6FF", "#8B7CFF"],
    tier: "premium",
    brief:
      "SIGNATURE template (premium flagship): restrained, expensive, unhurried. Every line earns its place. Hook = a two-line promise of 2-5 words with the last word or phrase highlighted (e.g. 'Intelligence,\\nrefined.'), kicker 'Introducing <name>'. Then 2-3 product shots, each with a 3-6 word headline and a one-word kicker (the feature's name); one split for the key capability with 3 short items; one title card (2 lines, highlight the last word) as a breath before the proof; stats only from real numbers in the source (3 items, short labels); end card with a 2-4 word sign-off. Narration: calm, confident, complete sentences, never salesy, no exclamation marks. Transitions: push for product shots, zoom into stats, fade into title and end. 24-32 s.",
  },
  {
    id: "keynote",
    name: "Keynote",
    tagline: "The stage reveal.",
    description: "Pure black, one light. A thread of light sweeps your headline into being, the product rises under a spotlight, every cut breathes through black.",
    bestFor: "Premium launches, AI products, big announcements",
    fonts: "Mona Sans",
    opener: "Light sweep reveal",
    aspect: "16:9",
    voice: "el_eric",
    mood: "keynote",
    swatch: ["#000000", "#F5F5F7", "#7C6CFF"],
    brief:
      "KEYNOTE template: an on-stage product reveal. Very few words, said with total confidence. Hook = a short promise (2 lines, 3-6 words), kicker 'Introducing <name>'. 3-4 product shots with long holds and one calm line each, one split for the key capability, stats only from real numbers in the source, end card with a 2-4 word sign-off. Transitions mostly fade and push. 22-32 s.",
  },
  {
    id: "kinetic",
    name: "Kinetic",
    tagline: "Loud, fast, on the beat.",
    description: "Poster type that slams in word by word, accent colour fields, scrolling tickers and hard cuts on every beat. Built to stop the scroll.",
    bestFor: "D2C brands, commerce, sales and offers, apps for young audiences",
    fonts: "Anton + Archivo",
    opener: "Word barrage into a poster lockup",
    aspect: "16:9",
    voice: "el_brian",
    mood: "hype",
    swatch: ["#0B0B0B", "#F2EEE6", "#FF5B2E"],
    brief:
      "KINETIC template: a hype cut. Hook = two short punchy statements (e.g. 'Sell more.\\nWait less.'), 2-4 words each. Alternate product shots with short title cards (2-4 words, highlight the last word). Lines are short and rhythmic, max 10 words. Stats as single big numbers (one per beat). End on an imperative. Use wipe and zoom transitions often. 18-28 s.",
  },
  {
    id: "editorial",
    name: "Editorial",
    tagline: "A magazine feature.",
    description: "Warm paper, a serif with real italics, hairline rules, page numbers and figure captions. Your product shown like a plate in a print feature.",
    bestFor: "Research, writing, finance, design tools, thoughtful premium brands",
    fonts: "Instrument Serif + Hanken Grotesk",
    opener: "Masthead rule and rising serif headline",
    aspect: "16:9",
    voice: "el_alice",
    mood: "editorial",
    swatch: ["#EFEBE3", "#161512", "#B4442C"],
    brief:
      "EDITORIAL template: written like a magazine feature. Hook = an elegant observation in 2-3 short lines with the key phrase highlighted (set in italic), kicker 'Introducing <name>'. Title cards read as chapter openers (kicker like 'Chapter two' or a section name). Product shots get short caption-like headlines (they become figure captions). Calm, literate narration. End card with a balanced two-part line. 22-32 s.",
  },
  {
    id: "neon",
    name: "Neon Dev",
    tagline: "For developer tools.",
    description: "Near-black, a drifting dot grid and one electric colour. Opens with a command palette that types your hook, then a beam of light. Border-beam product frames and a bento of stats.",
    bestFor: "APIs, SDKs, dev tools, infra, AI platforms",
    fonts: "Geist + JetBrains Mono",
    opener: "Command palette → light beam",
    aspect: "16:9",
    voice: "el_daniel",
    mood: "tech",
    swatch: ["#07080A", "#EDEEF0", "#3DDC97"],
    brief:
      "NEON DEV template: for developers. Hook = the outcome in one technical promise (e.g. 'Ship payments\\nin one call.'); kicker = a 2-3 word command-like query in lowercase (it is typed into a command palette). Show code or the console first, then observability or results. Split scenes list concrete capabilities (items). Stats are concrete technical facts from the source. Product headlines are short and lowercase-friendly (they render as // comments). End with a builder-oriented line. 22-30 s.",
  },
  {
    id: "pop",
    name: "Pop",
    tagline: "Bright, bold, friendly.",
    description: "Cream paper, three loud colours from your brand, thick outlines, hard shadows and stickers that slap on with a bounce. Neo-brutalist and fun.",
    bestFor: "Consumer apps, fintech for people, food, social, creators",
    fonts: "Bricolage Grotesque",
    opener: "Colour tiles spring in, one word each",
    aspect: "16:9",
    voice: "el_matilda",
    mood: "playful",
    swatch: ["#FFF6E9", "#FF4F8B", "#57E66E"],
    brief:
      "POP template: playful and friendly. Hook = 2-4 very short words or two tiny sentences (each word lands on its own colour tile), kicker a cheeky 1-3 word sticker. Product headlines are short sticker captions ('Scan. Tap. Done.'). Title cards are a relatable everyday moment ('Dinner for six?\\nSorted.'). Stats use tiny values. Warm, smiling narration. 18-28 s.",
  },
  {
    id: "fix",
    name: "Before → After",
    tagline: "Chaos, then calm.",
    description: "Opens inside the problem: a pile of windows, red badges, a ticking 'hours lost' counter and a glitching headline. Then a glitch snaps to a calm white world where your product fixes it.",
    bestFor: "Productivity, operations, B2B workflows, anything that removes a chore",
    fonts: "Space Grotesk",
    opener: "Notification chaos + RGB-split headline",
    aspect: "16:9",
    voice: "el_ranbir",
    mood: "fix",
    swatch: ["#0E0D0F", "#FF3B3B", "#FAFAF8"],
    brief:
      "BEFORE/AFTER template. Scene 1 (hook) = the pain as a concrete number or chore ('47 vendors.\\n47 bank transfers.'), kicker = what is being lost ('Hours lost this month'). Scene 2 = a title card 'There's a better way.' with kicker 'Meet <name>' (it is still in the dark 'before' world). Everything after the first product shot is the calm 'after' world: 2-3 product shots, optionally a split with concrete benefits, stats as before/after outcomes, end card. 22-30 s.",
  },
  {
    id: "cinema",
    name: "Cinematic",
    tagline: "A movie trailer.",
    description: "Letterbox, film grain, dust in a beam of light and anamorphic flares. Expanded caps that track in, a serif italic for the key word, slow 3D orbits around your product.",
    bestFor: "Big launches, brand films, games, hardware, premium SaaS",
    fonts: "Hubot Sans Expanded + Instrument Serif",
    opener: "'<brand> presents' → flare → tracking title",
    aspect: "16:9",
    voice: "el_george",
    mood: "cinematic",
    swatch: ["#050506", "#ECE9E2", "#6C8CFF"],
    brief:
      "CINEMATIC template: a trailer. Hook = one grand line (4-7 words, 2 lines, one word highlighted), kicker a short tagline. Narration is sparse and dramatic, like a trailer voice (short sentences, pauses). 3 product shots with 2-4 word headlines (shown as subtitles), one title card near the end in the 'Coming soon / Opening near you' register, end card. Mostly fade transitions. 22-30 s.",
  },
  {
    id: "social",
    name: "Social Reel",
    tagline: "Made for Reels and Shorts.",
    description: "Vertical first. Big captions that follow the voice word by word, a progress bar, a brand chip and punch-in cuts. Works with the sound off.",
    bestFor: "Instagram Reels, YouTube Shorts, TikTok, WhatsApp status",
    fonts: "Plus Jakarta Sans",
    opener: "Hook pops in over your product",
    aspect: "9:16",
    voice: "el_sarah",
    mood: "social",
    swatch: ["#0C0C0E", "#FFE14D", "#7B5CFF"],
    brief:
      "SOCIAL REEL template, vertical. 4-6 scenes, 15-22 s. Hook = speak directly to the viewer in 3-6 words ('Sellers, stop typing listings.'); set the hook's ui to the most striking product screen (it plays blurred behind the words). VO is conversational and continuous (it becomes word-by-word captions): short sentences, no long lists. Product headlines are 1-4 word labels. End with a direct call to action.",
  },
];

export const templateMeta = (id?: string) => TEMPLATE_META.find((t) => t.id === id);
