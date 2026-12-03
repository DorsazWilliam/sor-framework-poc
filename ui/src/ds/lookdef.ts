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
  "pad-bar", "pad-params", "inset-content", "tab-inset", "tabs-gap", "pad-tabs",
  "r-input", "r-button", "r-panel", "r-dialog", "r-nav", "r-bar", "r-scrollbar", "r-badge", "r-check", "r-row", "bw",
  "icon", "icon-nav", "icon-cell", "icon-sm", "icon-stroke", "icon-action", "checkbox", "checkbox-sm", "w-lead", "fs-lead", "dot", "dot-status", "swatch",
  "scrollbar", "scrollbar-inset",
  "ease", "ease-in", "ease-in-out", "z-overlay", "z-toast",
  "focus-w", "focus-offset", "focus-ring", "input-border-bottom", "input-line", "input-focus-shadow", "control-shadow", "shadow-card",
  "dialog-fill", "dialog-fill-hover", "dialog-fill-pressed", "text-on-dialog-fill", "bw-dialog-action",
  "chrome-nav", "chrome-bar", "bg-overlay", "nav-current", "mark", "row-alt", "grid-head", "grid-head-text", "grid-rule", "col-rule", "bar-rule",
  "total-rule", "nav-icon", "fs-nav-group", "option-hover", "option-hover-text", "option-hover-mark", "chrome-params", "chrome-status",
  "h-field", "h-footer", "w-search", "h-search", "r-search", "search-fill", "h-primary", "r-primary", "r-option", "fs-dialog-title", "text-button",
  "tab-active", "bw-check", "ripple", "check-inset", "check-rest",
  "w-switch", "h-switch", "switch-thumb", "switch-thumb-on", "switch-outline", "switch-track", "switch-thumb-off", "icon-switch",
  "row-bleed", "fw-cell-agg", "cell-text-free", "cell-text-num",
  "float-fill", "float-text", "float-rule", "fs-float", "fw-cell-subject",
  "h-avatar", "fw-person", "h-tool", "icon-on", "w-param", "w-param-wide", "fs-params", "select-mark", "select-mark-text", "r-select-mark", "pad-select-mark", "input-border", "input-border-hover", "button-border", "button-border-hover", "grid-head-rule", "filter-row", "filter-row-rule", "sort-mark", "icon-filter", "h-filter", "pad-filter", "r-filter", "filter-fill", "fs-filter", "flag-fill", "flag-bar", "flag-text", "warning-on-fill", "cell-text-date", "count-fill", "count-text", "fw-count", "w-field-num", "w-field-date", "chart-grid", "chart-grid-dash", "chart-zero", "chart-current", "progress-track", "progress-track-rule", "progress-bar", "progress-target", "parts-rule", "tile-icon", "r-tile-icon", "tile-rule", "r-tile", "pad-tile", "tiles-fill",
  "combo-mark",
  "fs-donut",
  "w-app-mark",
  "fs-form",
  "pad-toast-icon", "r-toast-icon", "toast-icon-fill", "toast-error", "toast-success", "toast-info",
  "min-param-field",
  "h-note",
  "seg-clip",
  "dialog-rule",
  "r-popover",
  "popover-rule",
  "h-swatch-line",
  "r-swatch",
  "r-float",
  "toast-bottom",
  "seg-on-ring",
  "seg-check",
  "seg-divider",
  "r-seg",
  "w-seg",
  "seg-pad",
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
  // the calendar (SPEC §20 Calendrier)
  "w-cal-pane", "pad-cal-pane", "cal-pane-rule", "cal-gap", "w-cal-gutter", "h-cal-hour", "h-cal-head", "pad-cal-head", "cal-head-rule", "cal-heads-rule", "h-cal-allday", "cal-allday-rule", "cal-allday-label", "fs-cal-allday", "cal-band-inset", "r-cal-band", "fw-cal-band", "cal-band-icon", "cal-weekend-fr", "w-cal-fold", "cal-grid-end", "cal-rule-start", "cal-gutter-pad", "cal-hour-rule", "cal-half-rule", "cal-col-rule", "cal-noon-label", "r-cal-block", "pad-cal-block", "fs-cal-block", "lh-cal-block", "fs-cal-title", "fw-cal-title", "tracking-cal-block", "cal-mark-room", "cal-mark-top", "cal-mark-right", "icon-cal-mark", "w-cal-bar", "cal-block-gap", "cal-inset-l", "cal-inset-r", "cal-lane-gap", "h-cal-grip", "cal-hatch", "cal-origin-opacity", "cal-sub-opacity", "bw-cal-open", "fs-cal-day", "fw-cal-day", "lh-cal-day", "tracking-cal-day", "fw-cal-today", "fw-cal-today-name", "w-cal-today", "h-cal-day-line", "fs-cal-sums", "cal-head-inset", "cal-now-rule", "dot-cal-now", "pad-cal-pill", "fs-cal-holiday", "pad-cal-tip", "r-cal-tip", "cal-month-weekend-fr", "pad-cal-month", "cal-month-names-rule", "cal-month-rule", "fs-cal-month-name", "fw-cal-month-name", "tracking-cal-month-name", "pad-cal-month-name", "cal-month-align", "w-cal-weeknum", "pad-cal-cell", "h-cal-cell-head", "fs-cal-cell", "fw-cal-cell", "lh-cal-cell", "fs-cal-cell-small", "pad-cal-today", "h-cal-item", "cal-item-gap", "pad-cal-item", "r-cal-item", "fs-cal-item", "dot-cal-item", "h-cal-dot", "r-cal-dot", "fw-cal-more", "h-cal-strip", "fs-cal-mini", "fs-cal-mini-title", "fw-cal-mini-title", "pad-cal-mini-head", "w-cal-mini-day", "cal-mini-gap", "h-cal-mini-name", "fw-cal-mini-name", "cal-mini-case", "h-cal-mini-day", "r-cal-mini-sel", "r-cal-mini-end", "h-cal-section", "cal-section-gap", "pad-cal-section", "fs-cal-section", "fw-cal-section", "h-cal-person", "pad-cal-person", "r-cal-person", "cal-person-gap", "fw-cal-chosen", "fs-cal-sums-pane", "lh-cal-sums", "fw-cal-sum", "h-cal-project", "cal-project-rule", "fs-cal-project", "h-cal-project-bar", "pad-cal-sums-card", "r-cal-sums-card", "fs-cal-total", "fw-cal-total", "h-cal-nav", "pad-cal-nav", "cal-nav-rule", "w-cal-person-pick", "fs-cal-heading", "fw-cal-heading", "h-cal-chip", "pad-cal-chip", "w-cal-card", "h-cal-card", "pad-cal-card", "r-cal-card", "fs-cal-card", "fs-cal-card-title", "fw-cal-card-title", "icon-cal-card", "h-cal-band", "cal-band-bleed", "cal-card-bleed", "cal-swatch-top", "pad-cal-card-head", "pad-cal-card-row", "h-cal-card-row", "w-cal-card-label", "pad-cal-card-foot", "cal-card-foot-rule", "pad-cal-badge", "fw-cal-badge", "cal-legend-gap", "fs-cal-legend", "fw-cal-legend", "w-cal-swatch", "h-cal-swatch", "r-cal-swatch", "cal-swatch-bar", "pad-cal-corner", "dot-cal-key", "r-cal-key",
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
  // the calendar (SPEC §20 Calendrier): project hues, people hues, and its colours
  "cal-hue-1", "cal-hue-2", "cal-hue-3", "cal-hue-4", "cal-hue-5", "cal-hue-6", "cal-person-1", "cal-person-2", "cal-person-3", "cal-person-4", "cal-person-5", "cal-person-6", "cal-tint", "cal-tint-person", "cal-tint-base", "cal-ink", "cal-ink-person", "cal-ink-base", "cal-sub", "cal-hover", "cal-ring", "cal-line", "cal-line-base", "cal-open-fill", "cal-mark", "cal-mark-mix", "cal-state-layer", "shadow-cal-hover", "cal-selected-ring", "cal-bg", "cal-head-fill", "cal-hour-text", "cal-weekend-fill", "cal-holiday-fill", "cal-locked-fill", "cal-fold-fill", "cal-off-hours", "cal-noon", "cal-now", "cal-now-faint", "cal-today", "cal-cursor", "cal-sweep", "cal-tip-fill", "cal-tip-text", "cal-tip-shadow", "cal-band-fill", "cal-band-text", "cal-month-name", "cal-month-off", "cal-month-holiday", "cal-month-locked", "cal-month-today", "cal-month-today-mark", "cal-short", "cal-more", "cal-month-tint", "cal-mini-sel", "cal-mini-sel-text", "cal-pane-fill", "cal-section-text", "cal-chosen", "cal-add", "cal-open-text", "cal-project-bar", "cal-sums-card", "cal-nav-fill", "cal-card-fill", "cal-card-icon", "cal-badge-fill", "cal-badge-text", "cal-badge-tint", "cal-swatch-open", "cal-selected-mix", "cal-selected-base", "cal-selected-text",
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
  // the calendar (SPEC §20 Calendrier): its period bar; the pane (mini month, people, sums) or the margin; a day's
  // head; an activity's block; the weekend's columns; a month's day; the current time; a block's detail; the legend;
  // the hours of the gutter; a public holiday in the week
  calNav: "bar" | "title" | "row" | "inline";
  calPane: "side" | "people" | "drawer" | "margin";
  dayHead: "meter" | "line" | "circle" | "numeral";
  calBlock: "bar" | "edge" | "chip" | "card";
  weekend: "hidden" | "narrow" | "full" | "folded";
  calMonth: "lines" | "dots" | "chips" | "strip";
  nowLine: "dot" | "gutter" | "pill";
  calCard: "card" | "popover" | "sheet" | "properties";
  calLegend: "status" | "corner" | "margin";
  hours: "padded" | "plain" | "bare";
  holiday: "band" | "column";
};

export type LookDef = {
  tokens: Record<SizeToken | (typeof weightTokens)[number], number> & Record<(typeof durationTokens)[number] | (typeof valueTokens)[number], string>;
  light: Record<(typeof themeTokens)[number], string>;
  dark: Record<(typeof themeTokens)[number], string>;
  form: Forms;
  icons: IconSet;
};
