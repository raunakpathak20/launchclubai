import type { UiVariant } from "../types";
import type { Shot } from "./shot";
import { checkout } from "./checkout";
import { code } from "./code";
import { dashboard } from "./dashboard";
import { upi } from "./upi";
import { payouts } from "./payouts";
import { voice } from "./voice";
import { search } from "./search";
import { chat } from "./chat";
import { benchmark } from "./benchmark";

export const SHOTS: Record<UiVariant, Shot> = { checkout, code, dashboard, upi, payouts, voice, search, chat, benchmark };
export type { Shot, Cue, Sfx } from "./shot";
