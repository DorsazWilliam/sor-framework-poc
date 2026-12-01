// What a look is (SPEC §20 Looks): token values, one form per part of the UI, an icon set. The token names are listed
// once here; a component reads a token as the CSS custom property of that name, and ui/dev/check-ds accepts no other.
import type { IconSet } from "./icons/names";

// Lengths in px that code also reads to lay out (grid rows and header, group and total rows, chart rows, check column).
export const sizeTokens = ["h-row", "h-group", "h-grid-header", "h-chart-row", "w-check"] as const;

// Motion durations: prefers-reduced-motion sets them to 0s.
export const durationTokens = ["dur", "dur-pulse"] as const;

// CSS values the same in light and dark. A display time (t-saved: how long the "saved" mark shows) is not motion: it
// stays under reduced motion.
export const valueTokens = [
  "t-saved",
  "font", "fs-caption", "fs-grid", "fs-body", "fs-section", "fs-title", "fs-figure", "fs-sup", "fw-semibold", "lh", "lh-figure",
  "h-control", "h-compact", "h-commandbar", "h-tab", "h-nav", "h-params", "h-status", "h-badge", "h-sep", "h-progress",
  "h-meter", "h-skeleton", "w-nav", "w-nav-collapsed", "w-drawer", "w-mark", "w-nav-mark", "w-flag",
  "s-0", "s-1", "s-2", "s-3", "s-4", "s-5", "s-6", "s-7", "s-8", "cell-pad", "panel-pad", "nav-inset", "pad-nav-item", "pad-field-label",
  "r-input", "r-button", "r-panel", "r-dialog", "r-nav", "r-bar", "r-scrollbar", "bw",
  "icon", "icon-nav", "icon-cell", "icon-sm", "checkbox", "checkbox-sm", "dot", "dot-status", "swatch", "scrollbar", "scrollbar-inset",
  "ease", "ease-in", "ease-in-out", "z-overlay", "z-toast",
  "focus-w", "focus-offset", "focus-ring", "input-border-bottom", "input-line", "input-focus-shadow", "control-shadow", "shadow-card",
  "chrome-nav", "chrome-bar", "bg-overlay", "nav-current", "row-alt", "grid-rule",
] as const;

// Colours and shadows, one value per theme.
export const themeTokens = [
  "bg-app", "surface", "surface-subtle", "header", "border", "border-strong", "text", "text-muted", "text-disabled", "text-on-accent",
  "accent", "accent-hover", "accent-pressed", "accent-subtle", "accent-fill", "accent-fill-hover", "accent-fill-pressed", "text-on-fill",
  "selection", "hover", "pressed", "positive", "warning", "negative", "negative-subtle", "scrim", "shadow-overlay", "shadow-drawer",
  "chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "chart-6", "heat-0", "heat-1", "heat-2", "heat-3", "heat-4",
] as const;

export type Theme = "light" | "dark";
export type SizeToken = (typeof sizeTokens)[number];

// One named form per part (SPEC §20 Looks, table of forms). A part's union lists the forms its component implements.
export type Forms = {
  nav: "sidebar";
  primary: "bar";
  actions: "bar";
  search: "none";
  filters: "fields";
  list: "scroll";
  selection: "check";
  detail: "drawer";
  labels: "left";
  field: "box";
  boolean: "check";
  press: "none";
  menu: "list";
  dialog: "dialog";
  feedback: "toast";
  tabs: "underline";
  tiles: "cards";
};

export type LookDef = {
  tokens: Record<SizeToken, number> & Record<(typeof durationTokens)[number] | (typeof valueTokens)[number], string>;
  light: Record<(typeof themeTokens)[number], string>;
  dark: Record<(typeof themeTokens)[number], string>;
  form: Forms;
  icons: IconSet;
};
