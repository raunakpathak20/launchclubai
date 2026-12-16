import type { TemplateId } from "../types";
import { cinema } from "./cinema";
import { editorial } from "./editorial";
import { fix } from "./fix";
import { keynote } from "./keynote";
import { kinetic } from "./kinetic";
import { neon } from "./neon";
import { pop } from "./pop";
import { signature } from "./signature";
import { social } from "./social";
import type { TemplateDef } from "./types";

export const TEMPLATE_DEFS: Record<TemplateId, TemplateDef> = { keynote, kinetic, editorial, neon, pop, fix, cinema, social, signature };
export type { TemplateDef };
