// The one place that applies a look (SPEC §20 Looks): its tokens for the current theme become CSS custom properties on
// <html>, its forms data-form-<part> attributes; the current look's forms, code-read sizes and icon set are reactive
// state. Nothing remounts on a change.
import { durationTokens, weightTokens, type Theme } from "./lookdef";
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
    return {
      row: t["h-row"], group: t["h-group"], total: t["h-total"], head: t["h-grid-header"], chartRow: t["h-chart-row"], check: t["w-check"], ring: t["w-ring"],
      chart: t["h-chart"], donut: t["h-donut"], tick: t["h-tick"], track: t["h-track"], trackBar: t["h-track-bar"], heat: t["w-heat"],
      headLines: t["head-lines"],
    };
  },
  // The weight of a chart form in a row of tiles.
  weight(form: "bar" | "hbar" | "line" | "donut" | "progress" | "heatmap" | "table") {
    return looks[current.name].tokens[`grow-${form}`];
  },
};

export function applyLook(name: Look, theme: Theme) {
  current.name = name;
  current.theme = theme;
  const def = looks[name];
  const still = reducedMotion.matches ? Object.fromEntries(durationTokens.map((k) => [k, "0s"])) : {};
  const html = document.documentElement;
  const weights = new Set<string>(weightTokens);
  for (const [k, v] of Object.entries({ ...def.tokens, ...def[theme], ...still }))
    if (!weights.has(k)) html.style.setProperty(`--${k}`, typeof v === "number" ? `${v}px` : v);
  html.style.colorScheme = theme;
  // Each part's form as data-form-<part> on <html>: a part's stylesheet selects its form's anatomy by it.
  for (const [part, form] of Object.entries(def.form)) html.setAttribute(`data-form-${part}`, form);
}

reducedMotion.addEventListener("change", () => applyLook(current.name, current.theme));
