// The one place that applies a look (SPEC §20 Looks): its tokens for the current theme become CSS custom properties on
// <html>; the current look's forms, code-read sizes and icon set are reactive state. Nothing remounts on a change.
import { durationTokens, type Theme } from "./lookdef";
import { lookNames, looks, type Look } from "./looks";

const current = $state({ name: lookNames[0], theme: "light" as Theme });
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export const look = {
  get name() {
    return current.name;
  },
  get theme() {
    return current.theme;
  },
  get form() {
    return looks[current.name].form;
  },
  get icons() {
    return looks[current.name].icons;
  },
  // Lengths in px that code lays out with.
  get size() {
    const t = looks[current.name].tokens;
    return { row: t["h-row"], group: t["h-group"], head: t["h-grid-header"], chartRow: t["h-chart-row"], check: t["w-check"] };
  },
};

export function applyLook(name: Look, theme: Theme) {
  current.name = name;
  current.theme = theme;
  const def = looks[name];
  const still = reducedMotion.matches ? Object.fromEntries(durationTokens.map((k) => [k, "0s"])) : {};
  const style = document.documentElement.style;
  for (const [k, v] of Object.entries({ ...def.tokens, ...def[theme], ...still })) style.setProperty(`--${k}`, typeof v === "number" ? `${v}px` : v);
  style.colorScheme = theme;
}

reducedMotion.addEventListener("change", () => applyLook(current.name, current.theme));
