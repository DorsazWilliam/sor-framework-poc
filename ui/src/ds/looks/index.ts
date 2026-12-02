// The list of looks; the first is the default. Each has a label ui.look.<name> (ui/src/labels).
import type { LookDef } from "../lookdef";
import { dense } from "./dense";
import { mac } from "./mac";
import { material } from "./material";
import { craft } from "./craft";

export const looks = { dense, mac, material, craft } satisfies Record<string, LookDef>;
export type Look = keyof typeof looks;
export const lookNames = Object.keys(looks) as Look[];
