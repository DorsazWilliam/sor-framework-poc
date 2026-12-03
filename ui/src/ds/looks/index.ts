// The list of looks; the first is the default. Each has a label ui.look.<name> (ui/src/labels).
import type { LookDef } from "../lookdef";
import { graphite } from "./graphite";
import { aluminium } from "./aluminium";
import { ceramic } from "./ceramic";
import { linen } from "./linen";

export const looks = { graphite, aluminium, ceramic, linen } satisfies Record<string, LookDef>;
export type Look = keyof typeof looks;
export const lookNames = Object.keys(looks) as Look[];
