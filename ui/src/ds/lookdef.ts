// What a look is (SPEC §20 Looks): token values, one form per part of the UI, an icon set. The token names are listed
// once here; a component reads a token as the CSS custom property of that name, and ui/dev/check-ds accepts no other.
import type { IconSet } from "./icons/names";

// Lengths in px that code also reads to lay out (grid rows and header, group rows, the total row, chart rows, check
// column, a donut's ring; a chart's height, a donut's, the space a value tick takes, a progress track and its bar, the
// largest heatmap cell), and one count: the lines a column header's label may take, its column widening to hold it
// (0: the label keeps the column's width and is cut).
export const sizeTokens = ["h-row", "h-group", "h-total", "h-grid-header", "h-chart-row", "w-check", "w-ring", "h-chart", "h-donut", "h-tick", "h-track", "h-track-bar", "w-heat", "head-lines"] as const;

// The weight of a chart's form in a row of tiles (dashboard): numbers code reads, not CSS.
export const weightTokens = ["grow-bar", "grow-hbar", "grow-line", "grow-donut", "grow-progress", "grow-heatmap", "grow-table"] as const;

// Motion durations: prefers-reduced-motion sets them to 0s.
export const durationTokens = ["dur", "dur-pulse", "dur-ripple"] as const;

// CSS values the same in light and dark. A display time (t-saved: how long the "saved" mark shows) is not motion: it
// stays under reduced motion.
export const valueTokens = [
  "t-saved",
  "font", "font-features", "tracking", "tracking-title",
  "fs-caption", "fs-grid", "fs-grid-head", "fs-body", "fs-section", "fs-drawer-title", "fs-title", "fs-figure", "fs-total", "fs-sup",
  "fw-semibold", "fw-title", "fw-button", "fw-grid-head", "fw-figure", "fw-nav-current", "lh", "lh-figure",
  "h-control", "h-compact", "h-option", "h-commandbar", "h-contextual", "h-tab", "h-nav", "h-params", "h-status", "h-badge", "h-sep", "h-progress",
  "h-meter", "h-skeleton", "w-nav", "w-nav-collapsed", "w-drawer", "w-mark", "w-nav-mark", "w-flag",
  "s-0", "s-1", "s-2", "s-3", "s-4", "s-5", "s-6", "s-7", "s-8", "cell-pad", "panel-pad", "nav-inset", "pad-nav-item", "pad-field-label",
  "pad-bar", "pad-params", "pad-entry-bar", "lead-icon-inset", "inset-content", "tab-inset", "tabs-gap", "pad-tabs",
  "r-input", "r-button", "r-panel", "r-dialog", "r-nav", "r-bar", "r-scrollbar", "r-badge", "r-check", "r-row", "bw",
  "icon", "icon-nav", "icon-cell", "icon-sm", "icon-stroke", "icon-action", "checkbox", "checkbox-sm", "w-lead", "fs-lead", "dot", "dot-status", "swatch",
  "scrollbar", "scrollbar-inset",
  "ease", "ease-in", "ease-in-out", "z-overlay", "z-toast",
  "focus-w", "focus-offset", "focus-ring", "input-border-bottom", "input-line", "input-focus-border", "input-focus-shadow", "control-shadow", "shadow-card",
  "dialog-fill", "dialog-fill-hover", "dialog-fill-pressed", "text-on-dialog-fill", "bw-dialog-action",
  "chrome-nav", "chrome-bar", "bg-overlay", "nav-current", "mark", "row-alt", "grid-head", "grid-head-text", "grid-rule", "col-rule", "bar-rule",
  "total-rule", "nav-icon", "fs-nav-group", "option-hover", "option-hover-text", "option-hover-mark", "chrome-params", "chrome-status",
  "h-field", "h-footer", "w-search", "h-search", "r-search", "search-fill", "h-primary", "r-primary", "r-option", "fs-dialog-title", "text-button",
  "tab-active", "bw-check", "ripple", "check-inset", "check-rest",
  "w-switch", "h-switch", "switch-thumb", "switch-thumb-on", "switch-outline", "switch-track", "switch-thumb-off", "icon-switch",
  "row-bleed", "fw-cell-agg", "cell-text-free", "cell-text-num", "fs-foot", "day-rule", "day-active", "day-off", "line-active", "line-rule", "h-line", "text-derived",
  "float-fill", "float-text", "float-rule", "fs-float", "fw-cell-subject",
  "h-avatar", "fw-person", "h-tool", "icon-on", "w-param", "w-param-wide", "fs-params", "select-mark", "select-mark-text", "r-select-mark", "pad-select-mark", "input-border", "input-border-hover", "button-border", "button-border-hover", "grid-head-rule", "filter-row", "filter-row-rule", "sort-mark", "icon-filter", "h-filter", "pad-filter", "r-filter", "filter-fill", "fs-filter", "flag-fill", "flag-bar", "flag-text", "warning-on-fill", "cell-text-date", "count-fill", "count-text", "fw-count", "w-field-num", "w-field-date", "chart-grid", "chart-grid-dash", "chart-zero", "chart-current", "progress-track", "progress-track-rule", "progress-bar", "progress-target", "parts-rule", "tile-icon", "r-tile-icon", "tile-rule", "r-tile", "pad-tile", "tiles-fill", "gap-day", "pad-strip", "r-day", "day-fill", "day-ring", "day-active-text", "day-active-name", "day-active-sum", "day-active-figure", "day-active-today", "day-active-meter-track", "day-active-meter", "day-active-full", "day-active-mark", "line-field-rule", "line-field-fill",
  "combo-mark",
  "fs-donut",
  "r-line-field",
  "w-app-mark",
  "fs-form",
  "pad-toast-icon", "r-toast-icon", "toast-icon-fill", "toast-error", "toast-success", "toast-info",
  "min-param-field",
  "line-field-mark",
  "h-note",
  "line-field-anchor",
  "seg-clip",
  "line-field-gap",
  "dialog-rule",
  "r-popover",
  "popover-rule",
  "h-swatch-line",
  "r-swatch",
  "r-float",
  "toast-bottom",
  "line-field-label",
  "foot-chip-rule",
  "pad-foot-chip",
  "lh-foot-chip",
  "h-foot-chip",
  "seg-on-ring",
  "seg-check",
  "seg-divider",
  "r-seg",
  "w-seg",
  "seg-pad",
  "fw-week",
  "fs-week",
  "mark-ink",
  "mark-tint",
  "fs-person",
  "w-person",
  "part-name",
  "fw-donut",
  "fw-part-share",
  "fs-part-share",
  "part-share-inset",
  "part-share-basis",
  "pad-tiles",
  "gap-tiles",
  "figure-rule",
  "figure-fill",
  "field-num-align",
  "r-tab-mark",
  "tab-mark-inset",
  "tracking-button",
  "shadow-fab",
  "fs-search",
  "fw-total",
  "check-inset-head",
  "grid-head-sorted",
  "sort-rank",
  "fw-me",
  "fs-me",
  "w-me",
  "tracking-label",
  "r-app-mark",
  "icon-app-mark",
  "fs-app",
  "r-sheet",
  "h-appbar",
  // a cut cell text: whether its own box clips it (else its cell does) and how it ends (clip, ellipsis)
  "cell-text-clip", "cell-overflow",
  // the rule under the grid's header while the list is at its top (the rows pass under the header: grid-head-rule)
  "grid-head-rule-rest",
  // a group row: where its chevron starts, the gap to its label; how far a group's rows are indented per level
  "group-inset", "group-gap", "group-indent",
  // a check box's state layer (hover, focus) and a scroll bar's thumb
  "check-state", "scrollbar-thumb",
  // the colours of a whole's parts (a donut), in order
  "part-1", "part-2", "part-3", "part-4", "part-5", "part-6",
] as const;

// Colours and shadows, one value per theme.
export const themeTokens = [
  "bg-app", "surface", "surface-subtle", "card", "header", "border", "border-strong", "hairline", "text", "text-muted", "text-disabled",
  "text-on-accent", "accent", "accent-hover", "accent-pressed", "accent-subtle", "accent-fill", "accent-fill-hover", "accent-fill-pressed",
  "text-on-fill", "inverse", "text-inverse", "control",
  "selection", "hover", "pressed", "positive", "warning", "negative", "negative-subtle", "scrim", "shadow-overlay", "shadow-drawer",
  "chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "chart-6", "heat-0", "heat-1", "heat-2", "heat-3", "heat-4",
  "avatar", "selection-fill", "control-ring", "warning-bright",
  "warning-sign",
  "dialog-bg",
  "inverse-accent",
  "check-rule",
  "foot-chip-neg-text",
  "foot-chip-neg",
  "meter-track",
  "seg-on-text",
  "seg-on",
  "seg-fill",
  "seg-rule",
  "mark-ink-base",
  "tabs-rule",
  "fab-text",
  "fab-fill",
  "me-text",
  "me-fill",
  "app-mark-text",
  "app-mark-fill",
  // identity hues: a person's mark, a screen's icon in the nav
  "hue-1", "hue-2", "hue-3", "hue-4", "hue-5", "hue-6", "hue-7", "hue-8",
] as const;

export type Theme = "light" | "dark";
export type SizeToken = (typeof sizeTokens)[number];

// One named form per part (SPEC §20 Looks, table of forms). A part's union lists the forms its component implements.
export type Forms = {
  nav: "sidebar" | "rail" | "flat" | "source";
  heading: "bar" | "title" | "toolbar" | "tab";
  primary: "bar" | "header" | "fab";
  actions: "bar" | "contextual" | "floating";
  search: "none" | "field" | "icon";
  filters: "fields" | "chips" | "sentence";
  list: "scroll" | "pages" | "sections";
  selection: "check" | "fill" | "lead";
  detail: "drawer" | "inspector" | "sheet";
  labels: "left" | "right" | "stacked" | "properties";
  field: "box" | "floating" | "bare";
  boolean: "check" | "switch";
  press: "none" | "ripple";
  menu: "list" | "searchable" | "popup";
  dialog: "dialog" | "alert";
  feedback: "toast" | "alert" | "snackbar" | "inline";
  tabs: "underline" | "segmented";
  tiles: "cards" | "sections" | "icons" | "inline";
  columns: "declared" | "reading" | "typed";
  legend: "inline" | "list" | "side";
  target: "bar" | "step";
  refs: "text" | "chips";
  period: "fields" | "presets" | "range";
  ticks: "value" | "number";
  views: "button" | "icon" | "popup";
  meter: "track" | "over";
};

export type LookDef = {
  tokens: Record<SizeToken | (typeof weightTokens)[number], number> & Record<(typeof durationTokens)[number] | (typeof valueTokens)[number], string>;
  light: Record<(typeof themeTokens)[number], string>;
  dark: Record<(typeof themeTokens)[number], string>;
  form: Forms;
  icons: IconSet;
};
